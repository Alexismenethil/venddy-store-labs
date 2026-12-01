# contrato-api Specification

## Purpose

Hacer del contrato OpenAPI la fuente de verdad de la API: se publica para quien la consume, valida cada solicitud antes de ejecutar un caso de uso y comprueba cada respuesta durante las pruebas.

## Requirements

### Requirement: Contrato publicado
La API SHALL publicar su contrato OpenAPI 3.1.1 como documentación interactiva en `/api-docs` y como documento JSON en `/api-docs/openapi.json`.

#### Scenario: Documentación interactiva
- **WHEN** se abre `/api-docs/`
- **THEN** la API responde 200 con la documentación interactiva en HTML

#### Scenario: Contrato legible por máquinas
- **WHEN** se solicita `/api-docs/openapi.json`
- **THEN** la API responde 200 con un documento cuyo campo `openapi` es `3.1.1`

### Requirement: Solicitudes validadas contra el contrato
Fuera de la documentación servida en `/api-docs`, la API SHALL rechazar las solicitudes que incumplan el contrato antes de ejecutar un caso de uso y MUST indicar los parámetros o campos inválidos.

#### Scenario: Parámetro no documentado
- **WHEN** se solicita `GET /salud/en-vivo?desconocido=1`
- **THEN** la API responde 400 con el problema `solicitud-invalida`
- **AND** el problema nombra el parámetro `desconocido`

#### Scenario: Método no documentado
- **WHEN** se envía `DELETE /salud/en-vivo`
- **THEN** la API responde 405 con el problema `metodo-no-permitido`

### Requirement: Respuestas fieles al contrato
Durante las pruebas, la API MUST validar cada respuesta de las operaciones documentadas contra el contrato y SHALL convertir en un error 500 cualquier respuesta que no lo cumpla.

#### Scenario: Respuesta fuera del contrato
- **GIVEN** la validación de respuestas activa
- **WHEN** un caso de uso devuelve un estado que el contrato no admite
- **THEN** la API responde 500 con el problema `error-interno`
