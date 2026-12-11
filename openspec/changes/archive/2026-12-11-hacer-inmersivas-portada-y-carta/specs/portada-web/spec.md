## MODIFIED Requirements

### Requirement: Portada de Venddy Store
La página del dominio raíz SHALL presentar Venddy Store en una sola vista oscura: un titular con el tipo de negocio que cambia, una línea de apoyo, el botón «Ingresar a mi negocio» y una escena de platos que emergen de la oscuridad y, con un puntero, lo siguen con profundidad y una luz. MUST NOT enlazar la carta ni la pantalla de pedidos de ningún negocio. Con movimiento reducido, el titular y la escena MUST quedarse quietos. Las fotos decorativas MUST tener texto alternativo vacío.

#### Scenario: Portada de Venddy Store
- **WHEN** alguien abre `venddy.store`
- **THEN** ve el titular con su nombre accesible fijo, la escena de platos con texto alternativo vacío y el botón «Ingresar a mi negocio»

#### Scenario: Portada sin enlaces a cartas
- **WHEN** alguien recorre los enlaces de la portada
- **THEN** ninguno lleva a la carta de un negocio
