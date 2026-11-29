# Spec Delta

## MODIFIED Requirements

### Requirement: Hoja de producto
Al elegir un producto, la carta SHALL abrir una hoja modal con su foto, descripción, tamaños con precio y sabores máximos, sabores y toppings con «Incluido» o su precio. La hoja SHALL permitir elegir tamaño, sabores, toppings extra, cantidad de 1 a 20 y un mensaje de hasta 140 caracteres, y mostrar el total. Si el tamaño admite sabores, «Agregar al pedido» MUST esperar al menos uno y no admitir más que su máximo. Un producto agotado MUST NOT agregarse.

#### Scenario: Hoja con variantes
- **GIVEN** una copa con tres tamaños, cinco sabores, un topping incluido y otro de 200 céntimos
- **WHEN** se elige la copa
- **THEN** la hoja muestra los tres tamaños con su precio y cantidad de sabores, los cinco sabores, «Incluido» en el primer topping y `S/ 2.00` en el segundo

#### Scenario: Total de la hoja
- **GIVEN** la Copa Oreo con el tamaño «2 sabores» de 1300 céntimos y el fudge de 200
- **WHEN** se eligen ese tamaño, dos sabores, el fudge y la cantidad 2
- **THEN** la hoja muestra el total `S/ 30.00`

#### Scenario: Sabores requeridos
- **GIVEN** la hoja de la Copa Oreo con el tamaño «2 sabores»
- **WHEN** no hay sabores elegidos, y luego se eligen dos
- **THEN** «Agregar al pedido» está deshabilitado sin sabores, y con dos se habilita y el tercer sabor ya no se puede marcar
