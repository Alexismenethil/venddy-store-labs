## MODIFIED Requirements

### Requirement: Productos más vendidos
La respuesta SHALL listar hasta diez productos ordenados por importe, con sus unidades y la foto con la que se vendieron por última vez, o `null` si no tenían. MUST contar solo los pedidos cobrados y descontar las unidades retiradas.

#### Scenario: Unidades retiradas fuera del ranking
- **GIVEN** un pedido de tres Capuchinos con uno retirado antes de cobrarlo
- **WHEN** Ana consulta el reporte
- **THEN** el Capuchino suma dos unidades con su importe cobrado

#### Scenario: Productos vendidos con su foto
- **GIVEN** un Capuchino con foto cobrado hoy
- **WHEN** Ana consulta el reporte de hoy
- **THEN** el Capuchino trae la dirección de su foto

### Requirement: Comparación con la referencia
Un rango de hasta siete días SHALL compararse con los mismos días de la semana anterior; uno de hasta 31 días, con las mismas fechas del mes anterior; y uno más largo, con las mismas fechas del año anterior. Si el rango termina el último día de un mes, la referencia MUST terminar el último día de su mes. La respuesta MUST traer las fechas de la referencia con sus ventas, comprobantes y ticket promedio.

#### Scenario: Día comparado con la semana pasada
- **GIVEN** un martes
- **WHEN** Ana consulta ese día
- **THEN** la referencia es el martes anterior

#### Scenario: Semana comparada con la anterior
- **GIVEN** un rango de siete días
- **WHEN** Ana lo consulta
- **THEN** la referencia son los siete días inmediatamente anteriores

#### Scenario: Mes comparado con el anterior
- **GIVEN** noviembre del 1 al 30
- **WHEN** Ana consulta ese mes
- **THEN** la referencia va del 1 al 31 de octubre

#### Scenario: Año comparado con el anterior
- **GIVEN** el año 2025 completo
- **WHEN** Ana lo consulta
- **THEN** la referencia es el año 2024 completo

## REMOVED Requirements

### Requirement: Rango válido
**Reason**: el reporte anual necesita rangos de hasta un año, más que los 92 días anteriores.
**Migration**: «Rango de hasta un año» conserva las mismas reglas con 366 días como máximo.

## ADDED Requirements

### Requirement: Rango de hasta un año
`desde` y `hasta` SHALL ser fechas `AAAA-MM-DD`, con `desde` anterior o igual a `hasta`, `hasta` no posterior a hoy en Lima y 366 días como máximo. Un rango que no cumple MUST responder 422 con `rango-no-valido`.

#### Scenario: Rango invertido
- **WHEN** Ana consulta desde hoy hasta hace diez días
- **THEN** la API responde 422 con `rango-no-valido`

#### Scenario: Rango de más de un año
- **WHEN** Ana consulta un rango de 367 días
- **THEN** la API responde 422 con `rango-no-valido`
