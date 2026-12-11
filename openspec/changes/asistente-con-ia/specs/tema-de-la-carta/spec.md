# Spec Delta

## ADDED Requirements

### Requirement: Plato de portada
El administrador SHALL elegir el plato de portada de la carta con `PUT /catalogo/tema/portada`, o quitarlo enviando `null`. El plato MUST tener foto; si no la tiene, la API responde 422 `portada-sin-foto`. La carta pública SHALL incluir `platoDePortada`.

#### Scenario: Plato de portada elegido
- **WHEN** la administradora elige un plato con foto
- **THEN** la carta pública lo indica como portada; un plato sin foto responde `portada-sin-foto` y `null` lo quita
