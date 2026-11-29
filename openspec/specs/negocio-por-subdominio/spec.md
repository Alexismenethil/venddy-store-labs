# negocio-por-subdominio Specification

## Purpose

Identificar públicamente a cada negocio por el subdominio que registró en `venddy.store`, de modo que el comensal llegue siempre a la carta correcta y un subdominio desconocido no muestre nada.

## Requirements

### Requirement: Negocio identificado por su subdominio
`GET /api/v1/negocios/{subdominio}/carta` SHALL identificar al negocio por su subdominio registrado y responder 200 con su carta. Un subdominio no registrado o de un negocio suspendido MUST responder 404 con el problema `negocio-no-encontrado`, sin revelar cuál de los dos casos ocurrió.

#### Scenario: Subdominio registrado
- **GIVEN** un negocio activo con el subdominio `dulce-portal`
- **WHEN** se solicita `GET /api/v1/negocios/dulce-portal/carta`
- **THEN** la API responde 200 con la carta de ese negocio, que incluye su nombre y su subdominio

#### Scenario: Subdominio inexistente
- **WHEN** se solicita `GET /api/v1/negocios/no-registrado/carta`
- **THEN** la API responde 404 con el problema `negocio-no-encontrado`

#### Scenario: Negocio suspendido
- **GIVEN** un negocio suspendido con el subdominio `cerrado-temporal`
- **WHEN** se solicita su carta
- **THEN** la API responde 404 con el problema `negocio-no-encontrado`, igual que para un subdominio inexistente

### Requirement: Formato del subdominio
La API MUST rechazar con 400 y el problema `solicitud-invalida` un subdominio que no tenga entre 3 y 63 caracteres formados por letras minúsculas, dígitos y guiones internos, antes de consultar los negocios.

#### Scenario: Subdominio con formato inválido
- **WHEN** se solicita `GET /api/v1/negocios/Dulce_Portal/carta`
- **THEN** la API responde 400 con el problema `solicitud-invalida`
- **AND** el problema nombra el parámetro `subdominio`

### Requirement: Tipo de negocio
Cada negocio SHALL registrar su tipo, `cafeteria` o `restaurante`, y la carta MUST resolver con él la forma de foto que el negocio no eligió.

#### Scenario: Carta de un restaurante
- **GIVEN** un restaurante activo sin preferencias de tema guardadas
- **WHEN** se solicita su carta
- **THEN** el tema de la carta trae la forma de foto `redondeada`, la tipografía `editorial` y el fondo `liso`
