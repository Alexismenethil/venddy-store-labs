# Spec Delta

## ADDED Requirements

### Requirement: Lectura con IA del período
`GET /reportes/lectura` SHALL dar el estado del asistente y el cupo del negocio. `POST /reportes/lectura` con `desde` y `hasta` SHALL leer con la IA el reporte de ese rango. Ambas rutas MUST exigir el permiso de reportes.

#### Scenario: Lectura con IA desde Reportes
- **GIVEN** una administradora con su sesión
- **WHEN** pide la lectura de hoy
- **THEN** recibe la lectura con el cupo en 1 de 20, y Caja recibe 403
