# acceso-del-personal Specification

## Purpose

Permitir que el personal de un negocio entre con su PIN y opere con una sesión que se puede revocar en cualquier momento.

## Requirements

### Requirement: Personal para el ingreso
`GET /api/v1/negocios/{subdominio}/acceso` SHALL responder 200 con el identificador y el nombre del personal activo, ordenados por nombre, y MUST NOT incluir el rol, el PIN ni el estado de bloqueo.

#### Scenario: Personal para el ingreso
- **GIVEN** `dulce-portal` con Ana y Luis activos, y Rosa desactivada
- **WHEN** se consulta `GET /api/v1/negocios/dulce-portal/acceso`
- **THEN** la respuesta es 200 con Ana y Luis, y ningún elemento trae rol ni PIN

### Requirement: Ingreso con PIN
`POST /api/v1/negocios/{subdominio}/sesiones` con `personalId` y un PIN de seis dígitos SHALL responder 201 con un token opaco, su vencimiento a 12 horas y la persona con su rol. La base MUST guardar solo el resumen SHA-256 del token. Una persona inexistente, desactivada o con otro PIN MUST recibir el mismo 401 con `credenciales-no-validas`.

#### Scenario: Ingreso con PIN
- **GIVEN** Ana, administradora de `dulce-portal`, con su PIN
- **WHEN** envía su identificador y su PIN a `POST /api/v1/negocios/dulce-portal/sesiones`
- **THEN** la respuesta es 201 con un token de 43 caracteres, vencimiento a 12 horas y el rol `administrador`

#### Scenario: PIN incorrecto
- **GIVEN** Luis activo y Rosa desactivada
- **WHEN** Luis envía otro PIN y Rosa envía el suyo
- **THEN** ambos reciben 401 con `credenciales-no-validas` y el mismo cuerpo

#### Scenario: Sesión guardada como resumen
- **GIVEN** una sesión recién creada
- **WHEN** se lee su fila en PostgreSQL
- **THEN** la fila guarda el SHA-256 del token y ninguna columna contiene el token

### Requirement: Bloqueo por intentos fallidos
Cinco intentos fallidos seguidos de una persona SHALL bloquear su ingreso durante 15 minutos con 429, `acceso-bloqueado` y `retry-after`, aunque luego llegue el PIN correcto. Un ingreso correcto MUST reiniciar la cuenta. Los intentos simultáneos MUST contarse todos.

#### Scenario: Bloqueo tras cinco intentos
- **GIVEN** Luis sin intentos fallidos
- **WHEN** envía cinco PIN incorrectos y después el correcto
- **THEN** el sexto intento recibe 429 con `acceso-bloqueado` y `retry-after` de 900 segundos o menos

#### Scenario: Intentos fallidos en paralelo
- **GIVEN** Luis sin intentos fallidos
- **WHEN** llegan diez PIN incorrectos al mismo tiempo
- **THEN** ninguno entra y Luis queda bloqueado

### Requirement: Sesión comprobada en cada operación
Cada ruta protegida SHALL exigir `Authorization: Bearer <token>` y releer en PostgreSQL la sesión y a su persona. Una sesión ausente, vencida, revocada, de otro negocio o de una persona desactivada MUST recibir 401 con `sesion-no-valida`.

#### Scenario: Sesión vencida
- **GIVEN** una sesión cuyo vencimiento ya pasó
- **WHEN** se usa en `GET /api/v1/negocios/dulce-portal/sesion`
- **THEN** la respuesta es 401 con `sesion-no-valida`

#### Scenario: Sesión de otro negocio
- **GIVEN** una sesión válida de `cafe-alameda`
- **WHEN** se usa en `GET /api/v1/negocios/dulce-portal/sesion`
- **THEN** la respuesta es 401 con `sesion-no-valida`

#### Scenario: Sesión sin token
- **GIVEN** una solicitud sin `Authorization`
- **WHEN** llega a `GET /api/v1/negocios/dulce-portal/mesas`
- **THEN** la respuesta es 401 con `sesion-no-valida`

### Requirement: Cierre y revocación de sesiones
`DELETE /api/v1/negocios/{subdominio}/sesion` SHALL cerrar la sesión propia con 204. Una sesión revocada MUST rechazar toda operación desde la siguiente solicitud, incluidas las que llegan al mismo tiempo que la revocación termina.

#### Scenario: Cierre de sesión
- **GIVEN** la sesión de Luis
- **WHEN** la cierra y vuelve a usar el mismo token
- **THEN** el cierre responde 204 y el uso siguiente, 401 con `sesion-no-valida`

#### Scenario: Operación repetida tras revocar
- **GIVEN** la sesión de Ana y su revocación ya confirmada
- **WHEN** llegan cien solicitudes simultáneas a `GET /api/v1/negocios/dulce-portal/mesas` con ese token
- **THEN** las cien reciben 401 y ninguna devuelve mesas

#### Scenario: Personal desactivado sin acceso
- **GIVEN** Luis con una sesión válida
- **WHEN** un administrador lo desactiva
- **THEN** su sesión recibe 401 en la siguiente solicitud y su PIN ya no permite entrar
