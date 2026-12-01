# estaciones-de-cocina Specification

## Purpose

Organizar la preparación de cada negocio en estaciones, cada una con las secciones de la carta que prepara y su personal.

## Requirements

### Requirement: Estaciones del negocio
`GET /api/v1/negocios/{subdominio}/estaciones` SHALL responder 200 al administrador con cada estación (nombre, orden, si está activa y si es la principal, sus secciones y su personal) y con cada sección de la carta junto a la estación que la prepara. La principal MUST ser la estación activa de menor orden. Otro rol MUST recibir 403 con `permiso-denegado`.

#### Scenario: Lista de estaciones
- **GIVEN** Dulce Portal con Cocina, que prepara Crepes dulces y Salados con María, y Barra, que prepara Helados y Bebidas con Jorge
- **WHEN** Ana consulta las estaciones
- **THEN** la API responde 200 con las dos estaciones, sus secciones y su personal, y Cocina como principal

### Requirement: Alta de estación
`POST /api/v1/negocios/{subdominio}/estaciones` SHALL crear una estación activa con el nombre recibido, al final del orden, y responder 201. Un nombre que ya existe en el negocio, sin distinguir mayúsculas, MUST responder 409 con `nombre-en-uso`.

#### Scenario: Alta de estación
- **GIVEN** Ana con su sesión de administración
- **WHEN** crea la estación «Postres»
- **THEN** la API responde 201 y «Postres» aparece activa al final de la lista

#### Scenario: Nombre de estación repetido
- **GIVEN** la estación «Barra»
- **WHEN** Ana crea la estación «barra»
- **THEN** la API responde 409 con `nombre-en-uso`

### Requirement: Secciones y personal de una estación
`PATCH /api/v1/negocios/{subdominio}/estaciones/{id}` SHALL cambiar el nombre, mover a la estación las secciones de `seccionIds`, reemplazar su personal por `personalIds` y responder 200. Cada sección MUST quedar en una sola estación. Una sección o una persona que no es del negocio MUST responder 422 con `asignacion-no-valida`, y una estación ajena 404 con `estacion-no-encontrada`.

#### Scenario: Sección movida a otra estación
- **GIVEN** la sección Bebidas en Barra
- **WHEN** Ana asigna Bebidas a Cocina
- **THEN** la API responde 200 y Bebidas aparece solo en Cocina

#### Scenario: Personal asignado a una estación
- **GIVEN** Jorge, de preparación, asignado solo a Barra
- **WHEN** Ana asigna a Jorge también a Cocina
- **THEN** la API responde 200 y Jorge aparece en el personal de las dos estaciones

#### Scenario: Sección de otro negocio sin asignar
- **GIVEN** una sección de Café Alameda
- **WHEN** Ana la asigna a Barra de Dulce Portal
- **THEN** la API responde 422 con `asignacion-no-valida` y Barra conserva sus secciones

### Requirement: Estación en uso
`PATCH /api/v1/negocios/{subdominio}/estaciones/{id}` con `activa: false` SHALL dejar la estación fuera de las comandas nuevas y de las conexiones. Una estación que prepara alguna sección, que tiene comandas pendientes o que es la última activa del negocio MUST NOT desactivarse: la API responde 409 con `estacion-en-uso`.

#### Scenario: Estación en uso sin desactivar
- **GIVEN** Barra, que prepara Bebidas
- **WHEN** Ana desactiva Barra
- **THEN** la API responde 409 con `estacion-en-uso` y Barra sigue activa

### Requirement: Barra solo de bebidas en la semilla
La semilla SHALL crear en cada negocio de ejemplo una Cocina con la comida y una Barra solo con las secciones de bebidas, con personal asignado a cada una.

#### Scenario: Bebidas solo en la barra
- **GIVEN** la semilla de `dulce-portal` y `cafe-alameda`
- **WHEN** un pedido lleva una comida y una bebida
- **THEN** la comida llega a la comanda de Cocina y la bebida a la de Barra
