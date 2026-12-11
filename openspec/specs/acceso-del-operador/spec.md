# acceso-del-operador Specification

## Purpose

Permitir que solo las personas de la plataforma, identificadas con su cuenta de Google y autorizadas por su correo, entren a administrar los negocios de Venddy.

## Requirements

### Requirement: Proveedor de acceso de la plataforma
`GET /api/v1/plataforma/acceso` SHALL responder 200 con `proveedor: "google"` y el `clienteId` público cuando `GOOGLE_CLIENT_ID` está configurado. Sin esa variable, MUST responder `proveedor: "local"` fuera de producción y `proveedor: null` en producción.

#### Scenario: Acceso de la plataforma con Google
- **GIVEN** la API con `GOOGLE_CLIENT_ID` configurado
- **WHEN** se consulta `GET /api/v1/plataforma/acceso`
- **THEN** la respuesta es 200 con `proveedor: "google"` y ese `clienteId`

#### Scenario: Plataforma apagada en producción sin Google
- **GIVEN** la API en producción sin `GOOGLE_CLIENT_ID` y con `lucia@venddy.test` en `OPERADORES_DE_PLATAFORMA`
- **WHEN** se consulta el acceso y se intenta ingresar con una credencial local de ese correo
- **THEN** el acceso responde `proveedor: null` y el ingreso responde 503 con `cuentas-no-disponibles`

### Requirement: Ingreso del operador
`POST /api/v1/plataforma/sesion` con `{ credencial }` SHALL verificar la credencial igual que el ingreso de clientes y responder 201 con un token opaco, su vencimiento a 12 horas y el operador con su correo en minúsculas. La base MUST guardar solo el resumen SHA-256 del token.

#### Scenario: Ingreso del operador con Google
- **GIVEN** `OPERADORES_DE_PLATAFORMA` con `lucia@venddy.test` y una credencial de Google válida de `Lucia@Venddy.test`
- **WHEN** Lucía ingresa en la plataforma con esa credencial
- **THEN** la API responde 201 con el token y su vencimiento a 12 horas, y la base guarda solo el resumen del token
- **AND** `GET /api/v1/plataforma/sesion` con ese token responde 200 con el correo `lucia@venddy.test`

### Requirement: Solo operadores autorizados
El ingreso SHALL aceptar solo correos verificados que figuren en `OPERADORES_DE_PLATAFORMA`. Otro correo MUST responder 403 con `operador-no-autorizado`, y una credencial que no pasa la verificación, 401 con `credencial-no-valida`. Ninguno de los dos casos MUST crear una sesión.

#### Scenario: Correo fuera de la lista de operadores
- **GIVEN** una credencial de Google válida de `valeria.rios@correo.test`, que no está en `OPERADORES_DE_PLATAFORMA`
- **WHEN** intenta ingresar en la plataforma
- **THEN** la API responde 403 con `operador-no-autorizado` y no crea ninguna sesión

#### Scenario: Credencial del operador rechazada
- **GIVEN** credenciales de Google de `lucia@venddy.test` vencidas, de otra audiencia o con la firma alterada
- **WHEN** se intenta ingresar en la plataforma con cada una
- **THEN** la API responde 401 con `credencial-no-valida` y no crea ninguna sesión

### Requirement: Sesión del operador
`GET /api/v1/plataforma/sesion` con `Authorization: Bearer <token>` SHALL responder 200 con el operador y el vencimiento de una sesión vigente. `DELETE` sobre la misma ruta MUST revocarla y responder 204.

#### Scenario: Sesión del operador cerrada
- **GIVEN** Lucía con una sesión de operador vigente
- **WHEN** la cierra con `DELETE` y después consulta los negocios con el mismo token
- **THEN** el cierre responde 204 y la consulta responde 401 con `sesion-no-valida`

### Requirement: Sesión rechazada en la plataforma
Toda ruta de `/api/v1/plataforma` que exige sesión SHALL responder 401 con `sesion-no-valida` ante un token vencido o revocado, de un correo que ya no figura en `OPERADORES_DE_PLATAFORMA` o que no es de un operador, como el del personal de un negocio.

#### Scenario: Sesión del operador vencida
- **GIVEN** una sesión de Lucía que venció hace un minuto
- **WHEN** consulta `GET /api/v1/plataforma/negocios` con ese token
- **THEN** la respuesta es 401 con `sesion-no-valida`

#### Scenario: Operador retirado de la lista
- **GIVEN** Lucía con una sesión vigente
- **WHEN** la API se inicia sin su correo en `OPERADORES_DE_PLATAFORMA` y ella consulta los negocios
- **THEN** la respuesta es 401 con `sesion-no-valida`

#### Scenario: Sesión del personal en la plataforma
- **GIVEN** Ana, administradora de `dulce-portal`, con su sesión del personal vigente
- **WHEN** usa su token en `GET /api/v1/plataforma/negocios`
- **THEN** la respuesta es 401 con `sesion-no-valida`
