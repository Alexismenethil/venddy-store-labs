## ADDED Requirements

### Requirement: Pedido anulado en Mis pedidos
«Mis pedidos» SHALL mostrar un pedido anulado con el estado «Anulado» y sin la barra de avance, y MUST NOT mostrar el motivo.

#### Scenario: Pedido anulado en Mis pedidos
- **GIVEN** un pedido de la pestaña que la API devuelve `anulado`
- **WHEN** «Mis pedidos» relee su estado
- **THEN** muestra «Anulado» y oculta la barra de avance
