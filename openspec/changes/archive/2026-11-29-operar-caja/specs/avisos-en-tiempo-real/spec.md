## ADDED Requirements

### Requirement: Aviso de una comanda anulada o cambiada
Después de confirmar una anulación o un retiro de unidades, la API SHALL emitir `comanda:actualizada` a la sala de cada estación afectada, con el estado `anulada` si la comanda quedó sin unidades o con su estado actual si solo cambió.

#### Scenario: Aviso al anular un pedido
- **GIVEN** la pantalla de María conectada y un pedido con una comanda en Cocina
- **WHEN** Luis anula el pedido
- **THEN** la pantalla de María recibe `comanda:actualizada` con el estado `anulada`
