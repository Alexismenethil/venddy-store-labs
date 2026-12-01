## ADDED Requirements

### Requirement: Disponibilidad según el stock
La carta SHALL marcar no disponible un producto cuyo stock controlado está en cero o que incluye un topping controlado en cero, y no disponible, dentro de cada producto, un topping adicional controlado en cero. Un artículo sin control MUST NOT depender del stock. Esta marca sigue la caché de la carta: un pedido que agota un artículo se refleja al vencer la entrada, y PostgreSQL confirma el stock al registrar cada pedido.

#### Scenario: Producto sin stock en la carta
- **GIVEN** la Torta de chocolate con stock controlado en cero
- **WHEN** se consulta la carta de Dulce Portal
- **THEN** la torta aparece no disponible

#### Scenario: Topping incluido sin stock
- **GIVEN** un producto que incluye las Fresas frescas, controladas en cero
- **WHEN** se consulta la carta
- **THEN** ese producto aparece no disponible

#### Scenario: Topping adicional sin stock
- **GIVEN** las Fresas frescas controladas en cero y ofrecidas con precio en la Copa Oreo
- **WHEN** se consulta la carta
- **THEN** la Copa Oreo sigue disponible y su topping Fresas frescas aparece no disponible
