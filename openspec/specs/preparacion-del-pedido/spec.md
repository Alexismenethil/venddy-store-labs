# preparacion-del-pedido Specification

## Purpose

Dar a la cocina un tablero de sus comandas y llevar el pedido de recibido a entregado según lo que marca cada estación.

## Requirements

### Requirement: Comanda vista por la cocina
`POST /api/v1/negocios/{subdominio}/cocina/vistas` con hasta 100 comandas SHALL guardar la hora en que una pantalla mostró cada una por primera vez y responder 204. La primera comanda vista MUST pasar su pedido de `recibido` a `en_preparacion`. Las comandas de estaciones que la sesión no ve MUST ignorarse.

#### Scenario: Comanda vista pasa a preparación
- **GIVEN** un pedido `recibido` con una comanda en Cocina
- **WHEN** la pantalla de María informa que la mostró
- **THEN** la API responde 204, la comanda guarda la hora en que se vio y el pedido queda `en_preparacion`

### Requirement: Comanda lista o devuelta
`PUT /api/v1/negocios/{subdominio}/cocina/comandas/{id}/estado` con `lista` o `pendiente` SHALL cambiar la comanda, recalcular su pedido y responder 200: `listo` con todas sus comandas listas y `en_preparacion` si alguna vuelve a la cola. Repetir el estado actual MUST responder 200 sin cambios. Una comanda que la sesión no ve MUST responder 404 con `comanda-no-encontrada`, y la de un pedido entregado 409 con `pedido-cerrado`.

#### Scenario: Pedido listo con todas sus comandas
- **GIVEN** un pedido con comandas en Cocina y Barra
- **WHEN** María marca lista la de Cocina y después Jorge la de Barra
- **THEN** el pedido queda `en_preparacion` tras la primera y `listo` tras la segunda

#### Scenario: Comanda devuelta a la cola
- **GIVEN** un pedido `listo` con una sola comanda
- **WHEN** María la devuelve a `pendiente`
- **THEN** la API responde 200 y el pedido vuelve a `en_preparacion`

#### Scenario: Comanda de otra estación
- **GIVEN** una comanda de Barra
- **WHEN** María la marca lista
- **THEN** la API responde 404 con `comanda-no-encontrada`

#### Scenario: Comanda de un pedido entregado
- **GIVEN** un pedido entregado
- **WHEN** María devuelve su comanda a `pendiente`
- **THEN** la API responde 409 con `pedido-cerrado`

#### Scenario: Dos estaciones terminan a la vez
- **GIVEN** un pedido con comandas en Cocina y Barra
- **WHEN** María y Jorge marcan listas sus comandas al mismo tiempo
- **THEN** las dos respuestas son 200 y el pedido queda `listo`

### Requirement: Entrega del pedido
`POST /api/v1/negocios/{subdominio}/cocina/pedidos/{id}/entrega` SHALL pasar a `entregado` un pedido `listo` y responder 200; repetirla MUST responder 200 sin cambios. Un pedido que no está listo MUST responder 409 con `pedido-no-listo`, y uno sin comandas en las estaciones de la sesión 404 con `pedido-no-encontrado`.

#### Scenario: Pedido entregado desde el despacho
- **GIVEN** un pedido `listo`
- **WHEN** María registra su entrega
- **THEN** la API responde 200 y el pedido queda `entregado`

#### Scenario: Entrega antes de estar listo
- **GIVEN** un pedido con la comanda de Barra pendiente
- **WHEN** María registra su entrega
- **THEN** la API responde 409 con `pedido-no-listo`

### Requirement: Avance visible para el comensal
La consulta del comensal con su clave de seguimiento SHALL devolver el estado que dejó la cocina, y MUST NOT exponer las estaciones ni el personal.

#### Scenario: Pedido listo para el comensal
- **GIVEN** un pedido con todas sus comandas listas
- **WHEN** el comensal lo consulta con su clave de seguimiento
- **THEN** la API responde 200 con el estado `listo` y sin datos de las estaciones

### Requirement: Comandas anuladas fuera de la cocina
Una comanda SHALL quedar `anulada` cuando se anula su pedido o cuando un retiro la deja sin unidades. El tablero MUST dejar fuera las comandas anuladas, el estado del pedido MUST calcularse sin ellas, y un cambio sobre la comanda de un pedido anulado MUST responder 409 con `pedido-cerrado`.

#### Scenario: Comanda anulada fuera del tablero
- **GIVEN** un pedido con una comanda pendiente en Cocina
- **WHEN** Luis anula el pedido y María consulta el tablero
- **THEN** el tablero de María ya no tiene esa comanda

#### Scenario: Comanda vaciada por un retiro
- **GIVEN** un pedido con la comanda de Cocina lista y la de Barra pendiente
- **WHEN** Luis deja en cero la única línea de Barra
- **THEN** la comanda de Barra queda `anulada` y el pedido queda `listo`

#### Scenario: Comanda de un pedido anulado
- **GIVEN** un pedido anulado
- **WHEN** María marca lista su comanda
- **THEN** la API responde 409 con `pedido-cerrado`

### Requirement: Tablero de la cocina por rol
`GET /api/v1/negocios/{subdominio}/cocina` SHALL responder 200 con la hora del servidor, las estaciones de la sesión y sus comandas pendientes y listas de las últimas 12 horas, con número, mesa, estado del pedido, líneas y las estaciones que aún faltan. Preparación MUST ver solo las estaciones activas que tiene asignadas; el administrador y la caja, todas.

#### Scenario: Tablero de las estaciones asignadas
- **GIVEN** un pedido con comandas en Cocina y Barra, y María asignada solo a Cocina
- **WHEN** María consulta el tablero
- **THEN** ve solo la comanda de Cocina y que falta Barra

#### Scenario: Administrador con todas las estaciones
- **GIVEN** un pedido con comandas en Cocina y Barra
- **WHEN** Ana consulta el tablero
- **THEN** ve las dos comandas

#### Scenario: Caja con todas las estaciones
- **GIVEN** Luis con rol `caja` y un pedido con comandas en Cocina y Barra
- **WHEN** consulta el tablero
- **THEN** la API responde 200 con las dos comandas
