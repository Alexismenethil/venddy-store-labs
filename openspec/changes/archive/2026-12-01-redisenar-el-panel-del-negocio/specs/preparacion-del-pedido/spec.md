## REMOVED Requirements

### Requirement: Tablero de la cocina
**Reason**: La caja ya no recibe 403 en el tablero: ve todas las estaciones, como el administrador.
**Migration**: El tablero sigue igual en «Tablero de la cocina por rol».

## ADDED Requirements

### Requirement: Tablero de la cocina por rol
`GET /api/v1/negocios/{subdominio}/cocina` SHALL responder 200 con la hora del servidor, las estaciones de la sesión y sus comandas pendientes y listas de las últimas 12 horas, con número, mesa, estado del pedido, líneas y las estaciones que aún faltan. Preparación MUST ver solo las estaciones activas que tiene asignadas; el administrador y la caja, todas.

#### Scenario: Tablero de las estaciones asignadas
- **GIVEN** un pedido con comandas en Cocina y Barra, y María asignada solo a Cocina
- **WHEN** María consulta el tablero
- **THEN** ve solo la comanda de Cocina y que falta Barra

#### Scenario: Administrador con todas las estaciones
- **GIVEN** un pedido con comandas en Cocina y Barra
- **WHEN** Ana consulta el tablero
- **THEN** ve las dos comandas

#### Scenario: Caja con todas las estaciones
- **GIVEN** Luis con rol `caja` y un pedido con comandas en Cocina y Barra
- **WHEN** consulta el tablero
- **THEN** la API responde 200 con las dos comandas
