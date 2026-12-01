## ADDED Requirements

### Requirement: Barra solo de bebidas en la semilla
La semilla SHALL crear en cada negocio de ejemplo una Cocina con la comida y una Barra solo con las secciones de bebidas, con personal asignado a cada una.

#### Scenario: Bebidas solo en la barra
- **GIVEN** la semilla de `dulce-portal` y `cafe-alameda`
- **WHEN** un pedido lleva una comida y una bebida
- **THEN** la comida llega a la comanda de Cocina y la bebida a la de Barra
