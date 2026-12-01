## ADDED Requirements

### Requirement: Tema guardado por el administrador
`PUT /api/v1/negocios/{subdominio}/catalogo/tema` SHALL guardar las preferencias del negocio con las mismas validaciones de la vista previa y responder 200 con el tema resuelto y sus ajustes. La siguiente consulta de la carta MUST traer ese tema. El estilo de fondo `foto` sin una foto de fondo guardada MUST responder 422 con `foto-de-fondo-requerida`, y quitar la foto de fondo con `DELETE .../catalogo/tema/foto-de-fondo` MUST devolver el fondo a `liso`.

#### Scenario: Tema guardado desde la administración
- **GIVEN** Café Alameda con la paleta `carbon`
- **WHEN** Ana guarda la paleta `bosque` con la tipografía `clasica`
- **THEN** la API responde 200 y la siguiente consulta de la carta trae ese tema

#### Scenario: Fondo con foto sin foto guardada
- **GIVEN** Café Alameda sin foto de fondo
- **WHEN** Ana guarda el estilo de fondo `foto`
- **THEN** la API responde 422 con `foto-de-fondo-requerida` y el tema no cambia
