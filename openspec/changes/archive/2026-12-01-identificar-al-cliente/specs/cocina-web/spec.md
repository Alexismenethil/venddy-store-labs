## ADDED Requirements

### Requirement: Quién pide en la comanda
La comanda de la vista Cocina SHALL mostrar el nombre del cliente junto a la mesa y una marca «Para llevar» cuando corresponde.

#### Scenario: Comanda con el nombre del cliente
- **GIVEN** una comanda de la Mesa 4 a nombre de «Valeria» para llevar
- **WHEN** aparece en la cola
- **THEN** la comanda muestra «Valeria», la mesa y «Para llevar»
