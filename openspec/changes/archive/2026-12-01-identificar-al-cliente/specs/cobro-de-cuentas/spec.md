## ADDED Requirements

### Requirement: Nombres en la cuenta
Cada pedido de una cuenta por cobrar SHALL incluir el nombre del cliente y su consumo.

#### Scenario: Cuenta con los nombres de sus pedidos
- **GIVEN** la Mesa 4 con un pedido de «Valeria» para llevar y otro de «Diego» en la mesa
- **WHEN** la caja consulta las cuentas
- **THEN** la cuenta de la Mesa 4 trae los dos nombres con su consumo
