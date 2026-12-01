# pedido-por-qr Specification

## Purpose

Registrar desde la mesa el pedido del comensal, con precios y stock confirmados en el servidor y sin duplicados aunque la red falle.

## Requirements

### Requirement: Mesa identificada por su token
`GET /api/v1/negocios/{subdominio}/mesa` con `Authorization: Bearer <token>` SHALL responder 200 con el nombre de la mesa activa de ese token. Un token desconocido, regenerado, de una mesa inactiva o de otro negocio MUST responder 401 con el problema `mesa-no-valida`, igual en todos los casos. La base MUST guardar solo el resumen SHA-256 del token.

#### Scenario: Mesa reconocida
- **GIVEN** la mesa «Mesa 4» de `dulce-portal` con su token vigente
- **WHEN** se solicita `GET /api/v1/negocios/dulce-portal/mesa` con ese token
- **THEN** la API responde 200 con el nombre «Mesa 4»

#### Scenario: Token de mesa no válido
- **GIVEN** una mesa de `dulce-portal` cuyo token se regeneró y el token de una mesa de `cafe-alameda`
- **WHEN** se consulta la mesa o se registra un pedido en `dulce-portal` con cualquiera de los dos
- **THEN** la API responde 401 con el problema `mesa-no-valida` y no registra ningún pedido

#### Scenario: Token guardado como resumen
- **GIVEN** las mesas de la semilla
- **WHEN** se revisa la tabla de mesas
- **THEN** ninguna fila contiene un token en claro, solo su resumen SHA-256

### Requirement: Pedido con precios del servidor
`POST /api/v1/negocios/{subdominio}/pedidos` SHALL registrar el pedido de la mesa del token en estado `recibido`, con número correlativo por negocio, nombres y precios vigentes del catálogo y total en céntimos calculado en el servidor, y responder 201 con `Location` y la clave de seguimiento. El cuerpo MUST NOT admitir precios ni totales.

#### Scenario: Pedido registrado
- **GIVEN** la Copa Oreo de `dulce-portal` con el tamaño «2 sabores» de 1300 céntimos, la galleta incluida y el fudge de 200 céntimos
- **WHEN** la Mesa 4 pide 2 copas de 2 sabores con fresa, lúcuma y fudge
- **THEN** la API responde 201 con el estado `recibido`, la mesa «Mesa 4», un precio unitario de 1500, la galleta como incluida y un total de 3000 céntimos

#### Scenario: Precio enviado por el navegador
- **GIVEN** un pedido válido de la Mesa 4
- **WHEN** el cuerpo incluye `precioCentimos` en una línea o `totalCentimos`
- **THEN** la API responde 400 con el problema `solicitud-invalida` y no registra el pedido

#### Scenario: Número correlativo por negocio
- **GIVEN** `dulce-portal` con 7 pedidos y `cafe-alameda` sin pedidos
- **WHEN** se registra un pedido en cada negocio
- **THEN** reciben los números 8 y 1

### Requirement: Pedido rechazado sin cambios
Si alguna línea no se puede atender, la API MUST responder 422 con el problema `pedido-rechazado` y cada línea rechazada con su índice y motivo: `producto-no-disponible`, `tamano-no-disponible`, `sabores-fuera-de-rango`, `opcion-no-disponible` o `stock-insuficiente`. MUST NOT registrar el pedido ni cambiar existencias.

#### Scenario: Línea no disponible
- **GIVEN** un pedido con una línea válida y otra de un producto no disponible
- **WHEN** se registra
- **THEN** la API responde 422 con `pedido-rechazado`, la segunda línea con el motivo `producto-no-disponible` y ningún pedido registrado

#### Scenario: Sabores fuera de rango
- **GIVEN** el tamaño «2 sabores» de la Copa Oreo
- **WHEN** se piden tres sabores o ninguno
- **THEN** la API responde 422 con el motivo `sabores-fuera-de-rango` en esa línea

### Requirement: Reserva de stock con el pedido
En la transacción del pedido, la API SHALL descontar las existencias de los productos y toppings, incluidos o extra, que controlan stock, y guardar una reserva del pedido con un movimiento por existencia. Las existencias MUST NOT quedar negativas. Un producto o topping sin existencia registrada no controla stock.

#### Scenario: Reserva registrada
- **GIVEN** la Torta de chocolate con 12 tajadas en existencia
- **WHEN** se registra un pedido de 2 tajadas
- **THEN** la existencia queda en 10 y el pedido tiene 1 reserva con un movimiento de -2

#### Scenario: Stock insuficiente sin reserva parcial
- **GIVEN** 1 tajada de torta y 10 porciones de fresas frescas en existencia
- **WHEN** un pedido pide 2 tajadas y un crepe con fresas frescas
- **THEN** la API responde 422 con el motivo `stock-insuficiente` en la línea de la torta y ninguna existencia cambia

#### Scenario: Última unidad disputada
- **GIVEN** 1 tajada de torta en existencia
- **WHEN** dos mesas la piden al mismo tiempo con claves distintas
- **THEN** una recibe 201, la otra 422 con `stock-insuficiente` y la existencia queda en 0

### Requirement: Pedido idempotente
`POST .../pedidos` MUST exigir `Idempotency-Key` con un UUID, única por negocio y vigente 24 horas. Con la misma clave y el mismo contenido, la API SHALL responder 200 con el mismo pedido y su clave de seguimiento, sin registrar otro pedido ni otra reserva. Con la misma clave y otro contenido, MUST responder 409 con `clave-de-idempotencia-reutilizada`.

#### Scenario: Reintento con la misma clave
- **GIVEN** un pedido registrado con una clave
- **WHEN** se reenvía con la misma clave y el mismo contenido
- **THEN** la API responde 200 con el mismo identificador, número y clave de seguimiento, y sigue habiendo 1 pedido y 1 reserva

#### Scenario: Misma clave con otro contenido
- **GIVEN** un pedido registrado con una clave
- **WHEN** se envía la misma clave con otra cantidad
- **THEN** la API responde 409 con `clave-de-idempotencia-reutilizada` y no cambia nada

#### Scenario: Mil reintentos concurrentes
- **GIVEN** una clave y un pedido con una tajada de torta
- **WHEN** se registra 1 000 veces, con 50 registros a la vez
- **THEN** existen 1 pedido y 1 reserva, la existencia bajó una sola vez y todas las respuestas traen el mismo pedido

#### Scenario: Clave de otro negocio
- **GIVEN** una clave usada en `dulce-portal`
- **WHEN** la misma clave llega con un pedido de `cafe-alameda`
- **THEN** la API registra un pedido nuevo en `cafe-alameda`

#### Scenario: Clave vencida
- **GIVEN** una clave registrada hace más de 24 horas
- **WHEN** llega de nuevo con el mismo contenido
- **THEN** la API registra un pedido nuevo y responde 201

#### Scenario: Pedido sin clave
- **GIVEN** un pedido válido de la Mesa 4
- **WHEN** se envía sin la cabecera `Idempotency-Key` o con un valor que no es un UUID
- **THEN** la API responde 400 con `solicitud-invalida`

### Requirement: Límite de pedidos por mesa
La API SHALL aceptar como máximo `PEDIDOS_POR_MINUTO_POR_MESA` solicitudes de pedido por minuto para un mismo token de mesa, 10 por defecto, y MUST responder 429 con `demasiados-pedidos` y la cabecera `retry-after` al superarlo. El límite MUST contar por el resumen del token, nunca por el token.

#### Scenario: Límite de pedidos de una mesa
- **GIVEN** un límite de 2 pedidos por minuto
- **WHEN** la misma mesa envía la tercera solicitud de pedido en un minuto
- **THEN** la API responde 429 con `demasiados-pedidos` y la cabecera `retry-after`

### Requirement: Aviso después de confirmar
La API SHALL avisar cada pedido registrado mediante el contrato de avisos, solo después de confirmar la transacción. Un fallo del aviso MUST NOT deshacer el pedido ni cambiar la respuesta.

#### Scenario: Aviso fallido sin perder el pedido
- **GIVEN** un aviso que falla
- **WHEN** se registra un pedido
- **THEN** la API responde 201 y el pedido queda en PostgreSQL

#### Scenario: Sin aviso para un pedido rechazado
- **GIVEN** un pedido sin stock suficiente
- **WHEN** la API lo rechaza
- **THEN** no se emite ningún aviso

### Requirement: Nombre y consumo del pedido
`POST /api/v1/negocios/{subdominio}/pedidos` SHALL exigir `cliente.nombre`, de 2 a 40 caracteres sin contar los espacios de los extremos, y `consumo` con `mesa` o `llevar`, y guardarlos con el pedido. Un nombre vacío o un consumo distinto MUST responder 400 con `solicitud-invalida` sin registrar nada. El nombre y el consumo MUST formar parte del contenido que protege la clave de idempotencia.

#### Scenario: Pedido con nombre para llevar
- **GIVEN** la Mesa 4 de `dulce-portal`
- **WHEN** pide una Copa Oreo a nombre de «Valeria» con consumo `llevar`
- **THEN** la API responde 201 con `cliente.nombre` «Valeria» y `consumo` `llevar`, y el seguimiento los devuelve igual

#### Scenario: Pedido sin nombre
- **GIVEN** un pedido válido de la Mesa 4
- **WHEN** se envía sin nombre, con un nombre de espacios o con el consumo `delivery`
- **THEN** la API responde 400 con `solicitud-invalida` y no registra el pedido

### Requirement: Pedido en la cuenta del cliente
Con la cabecera `Sesion-De-Cliente` de una sesión vigente del mismo negocio, el pedido SHALL quedar en la cuenta del cliente. Una sesión vencida o desconocida MUST NOT impedir el pedido: se registra sin cuenta.

#### Scenario: Pedido en la cuenta del cliente
- **GIVEN** Valeria con una sesión vigente en `dulce-portal`
- **WHEN** pide desde la Mesa 4 con su sesión
- **THEN** el pedido queda en su cuenta y aparece en sus pedidos

#### Scenario: Sesión vencida al pedir
- **GIVEN** una sesión de cliente vencida
- **WHEN** se pide con esa sesión
- **THEN** la API responde 201 y el pedido queda sin cuenta, con el nombre enviado
