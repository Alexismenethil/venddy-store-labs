## ADDED Requirements

### Requirement: Preguntas al asistente del negocio
El administrador SHALL poder preguntar en lenguaje natural por las ventas de un rango de fechas. La API SHALL responder solo con las cifras de ese rango y descontar la consulta del cupo diario del negocio.

#### Scenario: Pregunta al asistente del negocio
- **WHEN** el administrador pregunta qué vendió más en un rango con ventas
- **THEN** el asistente recibe la pregunta con las cifras del rango, responde en pocas oraciones y el cupo baja en una consulta
