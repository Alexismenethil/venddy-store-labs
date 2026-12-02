## ADDED Requirements

### Requirement: Medios de pago con su logo
Cada medio de pago SHALL mostrarse con su logo o su imagen (efectivo, Yape, Plin, tarjeta y transferencia) en la hoja de cobro, la nota de venta y los cobros del turno. La imagen MUST ser decorativa y el nombre del medio MUST seguir visible o como nombre accesible.

#### Scenario: Medios de pago con su logo
- **GIVEN** la hoja de cobro de una cuenta
- **WHEN** Luis ve los medios de pago
- **THEN** cada botón muestra el logo de su medio y se nombra Efectivo, Yape, Plin, Tarjeta o Transferencia
