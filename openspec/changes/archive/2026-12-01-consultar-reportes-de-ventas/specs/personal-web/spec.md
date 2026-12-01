## MODIFIED Requirements

### Requirement: Panel según el rol
El panel SHALL mostrar solo las secciones permitidas por el rol: Cocina, Caja, Carta, Stock, Reportes, Mesas, Personal y Estaciones para el administrador; Cocina para preparación y Caja para caja, que entran directo a su vista. Ningún rol MUST ver una sección que su permiso no cubre.

#### Scenario: Panel según el rol
- **GIVEN** Luis con rol `caja` y Ana con rol `administrador`
- **WHEN** cada uno entra al panel
- **THEN** Ana ve Cocina, Caja, Carta, Stock, Reportes, Mesas, Personal y Estaciones, y Luis entra directo a la vista Caja sin ver las demás

#### Scenario: Preparación entra a la cocina
- **GIVEN** María con rol `preparacion`
- **WHEN** entra al panel
- **THEN** ve la vista Cocina con las comandas de sus estaciones
