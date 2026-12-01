## ADDED Requirements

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
