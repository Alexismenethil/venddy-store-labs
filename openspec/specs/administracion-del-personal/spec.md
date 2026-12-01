# administracion-del-personal Specification

## Purpose

Dar al administrador del negocio el control de su personal: altas, roles, PIN y sesiones.

## Requirements

### Requirement: Lista del personal
`GET /api/v1/negocios/{subdominio}/personal` SHALL responder 200 al administrador con cada persona, su rol, si está activa y hasta cuándo está bloqueada, y MUST NOT incluir el PIN ni su resumen.

#### Scenario: Lista del personal sin PIN
- **GIVEN** el personal de demostración de `dulce-portal`
- **WHEN** Ana consulta `GET /api/v1/negocios/dulce-portal/personal`
- **THEN** la respuesta es 200 con nombre, rol y estado de cada persona, y ningún campo de PIN

### Requirement: Alta de personal
`POST /api/v1/negocios/{subdominio}/personal` con nombre, rol y PIN SHALL responder 201 con la persona creada. Un nombre repetido sin distinguir mayúsculas MUST responder 409 con `nombre-en-uso`, y un PIN de seis cifras iguales o consecutivas, 422 con `pin-demasiado-simple`.

#### Scenario: Alta de personal
- **GIVEN** Ana con su sesión de administradora
- **WHEN** da de alta a «Pedro» con rol `preparacion` y PIN `582941`
- **THEN** la respuesta es 201 y Pedro puede entrar con ese PIN

#### Scenario: Nombre de personal repetido
- **GIVEN** Luis en el personal de `dulce-portal`
- **WHEN** Ana da de alta a «luis»
- **THEN** la respuesta es 409 con `nombre-en-uso`

#### Scenario: PIN demasiado simple
- **GIVEN** Ana con su sesión de administradora
- **WHEN** da de alta a una persona con PIN `123456` y luego con `777777`
- **THEN** ambas respuestas son 422 con `pin-demasiado-simple`

### Requirement: PIN restablecido
`PUT /api/v1/negocios/{subdominio}/personal/{id}/pin` SHALL reemplazar el PIN con 204, quitar el bloqueo y revocar las sesiones abiertas de esa persona.

#### Scenario: PIN restablecido
- **GIVEN** Luis bloqueado y con una sesión abierta
- **WHEN** Ana le asigna un PIN nuevo
- **THEN** la sesión anterior recibe 401, el PIN anterior falla y el nuevo permite entrar

### Requirement: Un administrador activo como mínimo
Un cambio que deje al negocio sin administradores activos SHALL responder 409 con `ultimo-administrador` y no cambiar nada. Dos cambios simultáneos MUST resolverse uno detrás de otro.

#### Scenario: Último administrador protegido
- **GIVEN** Ana como única administradora activa
- **WHEN** intenta asignarse el rol `caja` o desactivarse
- **THEN** ambas respuestas son 409 con `ultimo-administrador` y Ana sigue como administradora

#### Scenario: Dos administradores a la vez
- **GIVEN** Ana y Marta como únicas administradoras activas
- **WHEN** cada una asigna al mismo tiempo el rol `caja` a la otra
- **THEN** un cambio responde 200, el otro 409 con `ultimo-administrador`, y queda una administradora activa
