# anulacion-de-pedidos Specification

## Purpose

Anular pedidos o quitarles unidades antes de cobrarlos, con motivo y autor, sin descuadrar el stock.

## Requirements

### Requirement: Anulación con devolución de stock
`POST /api/v1/negocios/{subdominio}/pedidos/{id}/anulacion` con un motivo de 10 a 140 caracteres SHALL anular un pedido sin cobrar y responder 200. En una sola transacción, el pedido queda `anulado` con su motivo, autor y hora, sus comandas se anulan y vuelve al stock lo que la cocina aún no marcó listo, con un movimiento por existencia. Un pedido cobrado MUST responder 409 con `pedido-cobrado`. Estas rutas MUST exigir `cobrar-y-anular`.

#### Scenario: Anulación con devolución de stock
- **GIVEN** un pedido sin cobrar con dos Tortas de chocolate aún pendientes en Cocina
- **WHEN** Luis lo anula con el motivo «El cliente se retiró»
- **THEN** la API responde 200, el pedido queda `anulado` con su motivo y su autor, y la existencia de la torta sube en dos

#### Scenario: Anulación con una comanda lista
- **GIVEN** un pedido con stock controlado en una línea pendiente de Cocina y en otra ya lista en Barra
- **WHEN** Luis lo anula
- **THEN** solo vuelve al stock la línea pendiente, y la anulación registra la otra como no devuelta

#### Scenario: Pedido cobrado sin anular
- **GIVEN** un pedido cobrado
- **WHEN** Luis intenta anularlo
- **THEN** la API responde 409 con `pedido-cobrado` y nada cambia

#### Scenario: Anulación sin permiso
- **GIVEN** María con rol `preparacion`
- **WHEN** intenta anular un pedido
- **THEN** la API responde 403 con `permiso-denegado`

### Requirement: Unidades retiradas de un pedido
`PUT /api/v1/negocios/{subdominio}/pedidos/{id}/lineas/{indice}/cantidad` con una cantidad menor y un motivo SHALL reducir esa línea de un pedido sin cobrar, recalcular su total, actualizar su comanda y devolver al stock las unidades que la cocina no marcó listas. Repetir la cantidad actual MUST responder 200 sin cambios; una mayor, 422 con `cantidad-no-valida`; una línea inexistente, 404 con `linea-no-encontrada`. Dejar el pedido sin unidades MUST anularlo.

#### Scenario: Unidades retiradas de una línea
- **GIVEN** un pedido sin cobrar con dos Tortas de chocolate pendientes
- **WHEN** Luis deja la línea en una unidad con el motivo «El cliente pidió solo una»
- **THEN** la API responde 200, el total baja el precio de una torta, la comanda muestra una y la existencia sube en uno

#### Scenario: Retiro de la última unidad
- **GIVEN** un pedido con una sola línea de una unidad
- **WHEN** Luis deja esa línea en cero
- **THEN** el pedido queda `anulado` con el motivo del retiro

### Requirement: Anulación visible para el comensal
La consulta del comensal con su clave de seguimiento SHALL devolver el estado `anulado`, y MUST NOT exponer el motivo ni el autor.

#### Scenario: Pedido anulado para el comensal
- **GIVEN** un pedido anulado
- **WHEN** el comensal lo consulta con su clave de seguimiento
- **THEN** la API responde 200 con el estado `anulado` y sin el motivo
