# Spec Delta

## MODIFIED Requirements

### Requirement: Tarjeta de producto
Cada tarjeta SHALL mostrar la foto con la forma del tema y el nombre con la tipografía display. Si el producto está disponible, muestra el precio en soles con dos decimales y antepone «Desde» al menor precio cuando hay varios tamaños disponibles. Si el producto está agotado o no tiene tamaños disponibles, MUST mostrar «Agotado» y omitir el precio.

#### Scenario: Precio en soles
- **GIVEN** un producto con un solo tamaño disponible de 1250 céntimos
- **WHEN** se renderiza su tarjeta
- **THEN** el precio dice `S/ 12.50`

#### Scenario: Forma de foto del tema
- **GIVEN** las formas `arco`, `redondeada` y `recta`
- **WHEN** se renderiza la foto de un producto con cada una
- **THEN** la foto aplica la forma correspondiente

#### Scenario: Precio desde varios tamaños
- **GIVEN** un producto con tamaños disponibles de 900 y 1300 céntimos
- **WHEN** se renderiza su tarjeta
- **THEN** el precio dice `Desde S/ 9.00`

#### Scenario: Tarjeta sin tamaños disponibles
- **GIVEN** un producto sin tamaños disponibles
- **WHEN** se renderiza su tarjeta
- **THEN** la tarjeta muestra «Agotado» y ningún precio

#### Scenario: Producto agotado con tamaños disponibles
- **GIVEN** un producto marcado como no disponible por la API que conserva tamaños disponibles
- **WHEN** se renderiza su tarjeta
- **THEN** la tarjeta muestra «Agotado» y ningún precio
