## MODIFIED Requirements

### Requirement: Tema Venddy por defecto
Sin preferencias del negocio, el sistema SHALL resolver el tema Venddy: paleta `venddy`, tipografía `editorial`, fondo `liso` y foto `redondeada` para cualquier tipo de negocio. Cada opción que el negocio no eligió MUST tomar ese valor por defecto.

#### Scenario: Preferencias vacías
- **WHEN** se resuelve un tema sin preferencias para una cafetería
- **THEN** el tema usa la paleta `venddy`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`
- **AND** no informa ajustes

#### Scenario: Restaurante sin preferencias
- **WHEN** se resuelve un tema sin preferencias para un restaurante
- **THEN** el tema usa la paleta `venddy`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`

#### Scenario: Elección parcial del negocio
- **GIVEN** una cafetería que solo eligió la paleta `oceano`
- **WHEN** se resuelve su tema
- **THEN** el tema usa la paleta `oceano`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`
