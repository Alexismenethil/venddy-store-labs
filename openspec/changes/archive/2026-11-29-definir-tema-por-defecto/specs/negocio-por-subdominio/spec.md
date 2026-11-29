# Spec Delta

## ADDED Requirements

### Requirement: Tipo de negocio
Cada negocio SHALL registrar su tipo, `cafeteria` o `restaurante`, y la carta MUST resolver con él la forma de foto que el negocio no eligió.

#### Scenario: Carta de un restaurante
- **GIVEN** un restaurante activo sin preferencias de tema guardadas
- **WHEN** se solicita su carta
- **THEN** el tema de la carta trae la forma de foto `redondeada`, la tipografía `editorial` y el fondo `liso`
