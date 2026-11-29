# Spec Delta

## MODIFIED Requirements

### Requirement: Tema Venddy por defecto
Sin preferencias del negocio, el sistema SHALL resolver el tema Venddy: paleta `venddy`, tipografía `editorial`, fondo `liso`, y foto en `arco` para una cafetería o `redondeada` para un restaurante. Cada opción que el negocio no eligió MUST tomar ese valor por defecto.

#### Scenario: Preferencias vacías
- **WHEN** se resuelve un tema sin preferencias para una cafetería
- **THEN** el tema usa la paleta `venddy`, la tipografía `editorial`, la forma `arco` y el fondo `liso`
- **AND** no informa ajustes

#### Scenario: Restaurante sin preferencias
- **WHEN** se resuelve un tema sin preferencias para un restaurante
- **THEN** el tema usa la paleta `venddy`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`

#### Scenario: Elección parcial del negocio
- **GIVEN** una cafetería que solo eligió la paleta `oceano`
- **WHEN** se resuelve su tema
- **THEN** el tema usa la paleta `oceano`, la tipografía `editorial`, la forma `arco` y el fondo `liso`

### Requirement: Tema guardado por negocio
La carta de un negocio SHALL incluir el tema resuelto desde las preferencias que el negocio guardó, con las mismas garantías de contraste. Un negocio sin preferencias guardadas MUST recibir el tema por defecto de su tipo de negocio.

#### Scenario: Tema guardado en la carta
- **GIVEN** un negocio con la paleta `carbon`, la tipografía `moderna` y la forma de foto `redondeada` guardadas
- **WHEN** se consulta su carta
- **THEN** el tema de la carta es el que resulta de esas preferencias

#### Scenario: Negocio sin tema guardado
- **GIVEN** un negocio sin preferencias de tema guardadas
- **WHEN** se consulta su carta
- **THEN** la carta trae el tema por defecto de su tipo de negocio
