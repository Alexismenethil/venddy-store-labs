# Spec Delta

## MODIFIED Requirements

### Requirement: Carta sin conexión con la API
Si la API no responde, la página SHALL mostrar «Despertando la carta…» sin detalles técnicos, consultar `GET /salud/en-vivo` hasta 90 s y recargar la carta una sola vez cuando la API responda, sin que el comensal pulse nada. Si la API no responde en ese plazo o la carta sigue sin cargar, la página MUST explicar que la carta no pudo cargarse y ofrecer reintentar. Mientras la carta carga, la página muestra un esqueleto con la composición de la carta.

#### Scenario: API sin respuesta
- **GIVEN** la API detenida
- **WHEN** se abre la carta de un negocio
- **THEN** la página muestra «Despertando la carta…», sin el aviso de error ni detalles técnicos

#### Scenario: API que despierta
- **GIVEN** la carta abierta con la API detenida
- **WHEN** la API vuelve a responder `GET /salud/en-vivo` antes de 90 s
- **THEN** la página recarga la carta una sola vez, sin que el comensal pulse nada

#### Scenario: API que no despierta
- **GIVEN** la carta abierta con la API detenida
- **WHEN** pasan 90 s sin respuesta de la API
- **THEN** la página explica que la carta no pudo cargarse y ofrece reintentar, sin mostrar detalles técnicos
