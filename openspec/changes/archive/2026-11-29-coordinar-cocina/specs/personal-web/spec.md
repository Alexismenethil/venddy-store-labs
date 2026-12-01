## MODIFIED Requirements

### Requirement: Panel según el rol
El panel SHALL mostrar solo las secciones permitidas por el rol: Cocina, Mesas, Personal y Estaciones para el administrador, y Cocina para preparación, que entra directo a ella. Caja MUST NOT ver ninguna de estas secciones.

#### Scenario: Panel según el rol
- **GIVEN** Luis con rol `caja` y Ana con rol `administrador`
- **WHEN** cada uno entra al panel
- **THEN** Ana ve Cocina, Mesas, Personal y Estaciones, y Luis no ve ninguna de ellas

#### Scenario: Preparación entra a la cocina
- **GIVEN** María con rol `preparacion`
- **WHEN** entra al panel
- **THEN** ve la vista Cocina con las comandas de sus estaciones
