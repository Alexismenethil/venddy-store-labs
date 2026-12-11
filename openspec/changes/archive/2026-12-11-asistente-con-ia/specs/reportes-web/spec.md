# Spec Delta

## ADDED Requirements

### Requirement: Lectura con IA en Reportes
Si la IA está disponible, Reportes SHALL mostrar «Lectura con IA» bajo el resumen, con el cupo del día y «Leer este período». La lectura muestra el titular, los hallazgos y la sugerencia, y actualiza el cupo. Sin cupo, el botón MUST quedar deshabilitado; sin IA, la sección no aparece.

#### Scenario: Lectura con IA en Reportes
- **WHEN** la administradora toca «Leer este período»
- **THEN** ve el titular, dos hallazgos, la sugerencia y «Te quedan 19 de 20 consultas a la IA hoy»

#### Scenario: Lectura con IA sin cupo
- **GIVEN** el negocio ya usó sus 20 consultas de hoy
- **WHEN** abre Reportes
- **THEN** ve «Usaste las 20 consultas a la IA de hoy» y el botón deshabilitado
