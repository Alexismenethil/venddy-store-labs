# Spec Delta

## ADDED Requirements

### Requirement: Tema guardado por negocio
La carta de un negocio SHALL incluir el tema resuelto desde las preferencias que el negocio guardó, con las mismas garantías de contraste. Un negocio sin preferencias guardadas MUST recibir el tema Venddy por defecto.

#### Scenario: Tema guardado en la carta
- **GIVEN** un negocio con la paleta `carbon`, la tipografía `moderna` y la forma de foto `redondeada` guardadas
- **WHEN** se consulta su carta
- **THEN** el tema de la carta es el que resulta de esas preferencias

#### Scenario: Negocio sin tema guardado
- **GIVEN** un negocio sin preferencias de tema guardadas
- **WHEN** se consulta su carta
- **THEN** la carta trae el tema Venddy por defecto
