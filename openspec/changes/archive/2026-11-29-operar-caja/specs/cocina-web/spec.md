## ADDED Requirements

### Requirement: Pedido anulado en la cocina
Cuando una comanda de la cola o del despacho queda anulada, la vista Cocina SHALL quitarla y mostrar durante 12 s el aviso «Pedido N.º 12 anulado. No lo prepares.», que MUST cerrarse solo, sin pedir ningún toque.

#### Scenario: Aviso de anulación en la cocina
- **GIVEN** la vista Cocina con la comanda del pedido 12 en la cola
- **WHEN** llega `comanda:actualizada` con el estado `anulada` y la web relee el tablero
- **THEN** la comanda sale de la cola y aparece «Pedido N.º 12 anulado. No lo prepares.»
