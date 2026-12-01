## ADDED Requirements

### Requirement: Quién pide en la caja
La cuenta en la vista Caja SHALL mostrar el nombre de cada pedido y la marca «Para llevar» cuando corresponde.

#### Scenario: Cuenta para llevar en la caja
- **GIVEN** la cuenta de la Mesa 4 con un pedido de «Valeria» para llevar
- **WHEN** Luis la abre
- **THEN** ve «Valeria» y «Para llevar» en ese pedido
