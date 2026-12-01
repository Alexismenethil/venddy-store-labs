# control-de-existencias Specification

## Purpose

Controlar el stock de productos y toppings sin recetas, con ajustes idempotentes y trazables por autor y negocio, sin aceptar nunca una cantidad negativa.

## Requirements

### Requirement: Control activado por artículo
`POST /api/v1/negocios/{subdominio}/inventario` con un producto o un topping y una cantidad inicial SHALL activar su control, registrar un movimiento `conteo` con su autor y responder 201. Si el artículo ya está controlado MUST responder 409 con `stock-ya-controlado`. `DELETE .../inventario/{id}` SHALL desactivar el control y responder 204: los pedidos dejan de reservar ese artículo y su historial se conserva. Toda ruta de `/inventario` MUST exigir `ajustar-stock`.

#### Scenario: Stock controlado desde una cantidad
- **GIVEN** el Crepe de fresa sin stock controlado
- **WHEN** Ana activa su control con 15 unidades
- **THEN** la API responde 201, la existencia queda en 15 con un conteo de Ana y el siguiente pedido de un crepe la deja en 14

#### Scenario: Stock ya controlado
- **GIVEN** la Torta de chocolate con stock controlado
- **WHEN** Ana intenta activar su control otra vez
- **THEN** la API responde 409 con `stock-ya-controlado` y la cantidad no cambia

#### Scenario: Control desactivado con historial
- **GIVEN** la Torta de chocolate controlada en cero y con movimientos
- **WHEN** Ana desactiva su control y llega un pedido de una torta
- **THEN** el pedido se acepta sin reservar, la carta no la marca no disponible y su historial sigue consultable

#### Scenario: Ajuste sin permiso
- **GIVEN** Luis con rol `caja`
- **WHEN** intenta registrar una entrada de la Torta de chocolate
- **THEN** la API responde 403 con `permiso-denegado` y la existencia no cambia

### Requirement: Ajustes trazables
`POST /api/v1/negocios/{subdominio}/inventario/{id}/ajustes` SHALL registrar un ajuste `conteo` (la cantidad contada), `entrada` (las unidades que llegan) o `merma` (las unidades que se pierden), con una nota opcional de hasta 140 caracteres y su autor, y responder 201 con el movimiento y la cantidad resultante. Una merma mayor que la cantidad disponible MUST responder 422 con `stock-insuficiente` sin cambios.

#### Scenario: Entrada de mercadería
- **GIVEN** la Torta de chocolate con 12 unidades
- **WHEN** Ana registra una entrada de 8 con la nota «Pedido del proveedor»
- **THEN** la API responde 201, la existencia queda en 20 y el movimiento guarda +8, la nota y a Ana

#### Scenario: Conteo físico
- **GIVEN** la Torta de chocolate con 12 unidades
- **WHEN** Ana cuenta 9
- **THEN** la existencia queda en 9 y el movimiento `conteo` guarda −3

#### Scenario: Merma mayor que el stock
- **GIVEN** las Fresas frescas con 2 unidades
- **WHEN** Ana registra una merma de 3
- **THEN** la API responde 422 con `stock-insuficiente` y la existencia sigue en 2

### Requirement: Ajuste idempotente
Cada ajuste MUST llevar `Idempotency-Key`. La misma clave con el mismo ajuste SHALL responder 200 con el movimiento original sin aplicarlo otra vez; con otro ajuste MUST responder 409 con `clave-de-idempotencia-reutilizada`.

#### Scenario: Ajuste reenviado con su clave
- **GIVEN** una entrada de 8 ya registrada con su clave
- **WHEN** el navegador la reenvía con la misma clave
- **THEN** la API responde 200 con el mismo movimiento y la existencia subió una sola vez

#### Scenario: Clave de ajuste con otro contenido
- **GIVEN** una entrada de 8 registrada con su clave
- **WHEN** llega una merma de 2 con la misma clave
- **THEN** la API responde 409 con `clave-de-idempotencia-reutilizada` y nada cambia

### Requirement: Stock nunca negativo
Los ajustes y los pedidos SHALL cambiar cada existencia con una actualización protegida de su fila, y PostgreSQL MUST rechazar una cantidad negativa aunque la aplicación falle.

#### Scenario: Mermas y pedidos simultáneos
- **GIVEN** la Torta de chocolate con 10 unidades
- **WHEN** llegan a la vez 20 mermas de una unidad y 20 pedidos de una torta desde mesas distintas
- **THEN** la existencia termina en cero sin bajar nunca de cero, se aceptan exactamente 10 operaciones con su movimiento y la suma de los movimientos explica la cantidad final

### Requirement: Historial de movimientos
`GET /api/v1/negocios/{subdominio}/inventario/{id}/movimientos` SHALL responder 200 con los movimientos del artículo, del más reciente al más antiguo y de 50 en 50, cada uno con su tipo, cantidad con signo, nota, autor, hora y el número del pedido en reservas y devoluciones.

#### Scenario: Historial con autor y origen
- **GIVEN** la Torta de chocolate con una reserva del pedido N.º 7, su devolución por un retiro de Luis y después una entrada de Ana
- **WHEN** Ana consulta el historial
- **THEN** ve la entrada de Ana, la devolución de Luis con el pedido N.º 7 y la reserva del pedido N.º 7, en ese orden

### Requirement: Stock del negocio
`GET /api/v1/negocios/{subdominio}/inventario` SHALL responder 200 con los productos y toppings controlados del negocio, con su nombre, foto y cantidad. Un id de otro negocio MUST responder 404 con `existencia-no-encontrada`.

#### Scenario: Lista del stock controlado
- **GIVEN** Dulce Portal con la Torta de chocolate y las Fresas frescas controladas
- **WHEN** Ana consulta el stock
- **THEN** la API responde 200 con ambas y su cantidad, sin los artículos sin control

#### Scenario: Existencia de otro negocio
- **GIVEN** Ana de Dulce Portal y la existencia del Capuchino de Café Alameda
- **WHEN** intenta ajustarla desde Dulce Portal
- **THEN** la API responde 404 con `existencia-no-encontrada` y la existencia no cambia
