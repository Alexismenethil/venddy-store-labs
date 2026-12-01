# administracion-de-mesas Specification

## Purpose

Permitir que el administrador cree, desactive y renueve el código QR de las mesas de su negocio.

## Requirements

### Requirement: Mesas del negocio
`GET /api/v1/negocios/{subdominio}/mesas` SHALL responder 200 al administrador con cada mesa, su nombre y si está activa, en orden natural de nombre, y MUST NOT incluir tokens ni resúmenes.

#### Scenario: Lista de mesas
- **GIVEN** «Mesa 2», «Mesa 10» y «Barra» en `dulce-portal`
- **WHEN** Ana consulta `GET /api/v1/negocios/dulce-portal/mesas`
- **THEN** la respuesta es 200 con «Barra», «Mesa 2» y «Mesa 10» en ese orden, sin tokens

### Requirement: Alta de mesa con su código QR
`POST /api/v1/negocios/{subdominio}/mesas` con un nombre SHALL responder 201 con la mesa y su token, que no se vuelve a mostrar. La base MUST guardar solo su resumen SHA-256. Un nombre repetido sin distinguir mayúsculas MUST responder 409 con `nombre-en-uso`.

#### Scenario: Alta de mesa
- **GIVEN** Ana con su sesión de administradora
- **WHEN** da de alta «Terraza 1»
- **THEN** la respuesta es 201 con un token de 43 caracteres, y ese token abre la mesa en `GET /api/v1/negocios/dulce-portal/mesa`

#### Scenario: Nombre de mesa repetido
- **GIVEN** la «Mesa 4» de `dulce-portal`
- **WHEN** Ana da de alta «mesa 4»
- **THEN** la respuesta es 409 con `nombre-en-uso`

### Requirement: Código QR regenerado
`POST /api/v1/negocios/{subdominio}/mesas/{id}/token` SHALL responder 200 con un token nuevo. El token anterior MUST recibir 401 con `mesa-no-valida` al verificar la mesa y al pedir, desde que termina la regeneración.

#### Scenario: Código QR regenerado
- **GIVEN** la «Mesa 4» con su token impreso
- **WHEN** Ana regenera su código QR
- **THEN** el token anterior recibe 401 con `mesa-no-valida` en la mesa y en un pedido, y el nuevo abre la «Mesa 4»

### Requirement: Mesa desactivada
`PATCH /api/v1/negocios/{subdominio}/mesas/{id}` SHALL cambiar el nombre o la activación de la mesa. Mientras esté desactivada, su token MUST recibir 401 con `mesa-no-valida`, y al reactivarla vuelve a servir.

#### Scenario: Mesa desactivada
- **GIVEN** la «Mesa 4» activa con su token
- **WHEN** Ana la desactiva, y después la reactiva
- **THEN** el token recibe 401 con `mesa-no-valida` mientras está desactivada y vuelve a abrir la mesa al reactivarla
