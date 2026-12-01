## ADDED Requirements

### Requirement: Nombre y consumo en la comanda
Cada comanda del tablero SHALL incluir el nombre del cliente y el consumo de su pedido.

#### Scenario: Comanda con nombre y consumo
- **GIVEN** un pedido de la Mesa 4 a nombre de «Valeria» para llevar
- **WHEN** la cocina consulta su tablero
- **THEN** la comanda trae «Valeria» y el consumo `llevar`
