## ADDED Requirements

### Requirement: Reporte bajo carga
`backend/tests/carga/reportes.k6.js` SHALL pedir el reporte de los últimos 30 días de los negocios de la base de ensayo, a una consulta por segundo durante 2 min, con la API a 0,5 CPU y 512 MB. MUST exigir un p95 de 3 s o menos y menos de 1 % de errores, como pide EQ04.

#### Scenario: Umbrales del ensayo de reportes
- **WHEN** se revisa el guion de reportes
- **THEN** declara el rango de 30 días, una consulta por segundo durante 2 min, un p95 de 3 s o menos y menos de 1 % de errores
