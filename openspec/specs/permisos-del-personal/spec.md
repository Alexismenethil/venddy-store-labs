# permisos-del-personal Specification

## Purpose

Autorizar cada operación del personal según su rol, con la matriz de permisos del análisis.

## Requirements

### Requirement: Matriz de permisos por rol
La API SHALL autorizar las operaciones del personal así: preparación cambia la preparación; caja cobra y anula, y opera turno y arqueo; administración puede todo lo anterior y además ajusta stock, configura catálogo y personal, y consulta reportes. Una operación fuera del rol MUST responder 403 con `permiso-denegado`.

#### Scenario: Matriz de permisos completa
- **GIVEN** los roles `administrador`, `caja` y `preparacion`, y las seis operaciones del personal
- **WHEN** se evalúan las 18 combinaciones
- **THEN** cada combinación coincide con la matriz de `01-actores.md`

#### Scenario: Operación sin permiso
- **GIVEN** Luis con rol `caja` y una sesión válida
- **WHEN** consulta `GET /api/v1/negocios/dulce-portal/mesas`
- **THEN** la respuesta es 403 con `permiso-denegado`

### Requirement: Rol vigente en cada solicitud
La autorización SHALL usar el rol guardado al momento de cada solicitud, no el que tenía la persona al entrar. Un cambio de rol MUST valer desde la siguiente solicitud sin volver a ingresar.

#### Scenario: Rol cambiado sin volver a ingresar
- **GIVEN** Marta con rol `administrador` y una sesión que ya consultó las mesas
- **WHEN** otro administrador le asigna el rol `caja`
- **THEN** su siguiente `GET /api/v1/negocios/dulce-portal/mesas` responde 403 con `permiso-denegado`
