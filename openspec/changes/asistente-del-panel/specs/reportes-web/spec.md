## ADDED Requirements

### Requirement: Asistente flotante del panel
Cuando la IA está activa, el panel del administrador SHALL mostrar un botón flotante que abre un chat con el asistente. El chat SHALL ofrecer preguntas frecuentes, entre ellas la lectura de la semana, aceptar preguntas escritas o dictadas por voz cuando el navegador lo permite, y mostrar el cupo de hoy.

#### Scenario: Asistente flotante del panel
- **WHEN** el administrador abre el asistente, pide la lectura de la semana y escribe una pregunta
- **THEN** ve la lectura y la respuesta en la conversación, con el cupo actualizado

#### Scenario: Pregunta dictada por voz
- **WHEN** el administrador toca el micrófono y dicta su pregunta
- **THEN** la pregunta se envía al terminar de hablar y la respuesta aparece en la conversación
