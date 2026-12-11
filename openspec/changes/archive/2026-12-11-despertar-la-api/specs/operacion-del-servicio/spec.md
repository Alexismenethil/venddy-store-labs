# Spec Delta

## ADDED Requirements

### Requirement: API despierta en horario de atención
Un flujo programado de GitHub Actions SHALL consultar `GET /salud/en-vivo` de la API publicada cada 10 minutos de 7:00 a 23:00, hora de Lima, para que el plan gratuito de Render no la duerma en ese horario. El flujo MUST NOT consultar rutas que lean la base.

#### Scenario: Llamada programada a la API
- **WHEN** se revisa el flujo programado de la API
- **THEN** consulta `GET /salud/en-vivo` de producción cada 10 minutos entre las 12:00 y las 3:59 UTC, que en Lima son de 7:00 a 22:59, y no consulta otra ruta
