# cuentas-de-cliente Specification

## Purpose

Permitir que el comensal se identifique, si quiere, con su cuenta de Google en un negocio, vea sus pedidos y cierre su sesión, sin que una cuenta se mezcle con la de otro negocio.

## Requirements

### Requirement: Proveedor de acceso del cliente
`GET /api/v1/negocios/{subdominio}/clientes/acceso` SHALL responder 200 con `proveedor: "google"` y el `clienteId` público cuando `GOOGLE_CLIENT_ID` está configurado. Sin esa variable, MUST responder `proveedor: "local"` fuera de producción y `proveedor: null` en producción.

#### Scenario: Acceso con Google configurado
- **GIVEN** la API con `GOOGLE_CLIENT_ID` configurado
- **WHEN** se consulta `GET /api/v1/negocios/dulce-portal/clientes/acceso`
- **THEN** la respuesta es 200 con `proveedor: "google"` y ese `clienteId`

#### Scenario: Cuentas apagadas en producción sin Google
- **GIVEN** la API en producción sin `GOOGLE_CLIENT_ID`
- **WHEN** se consulta el acceso y se intenta ingresar con una credencial local
- **THEN** el acceso responde `proveedor: null` y el ingreso responde 503 con el problema `cuentas-no-disponibles`

### Requirement: Ingreso con credencial verificada
`POST /api/v1/negocios/{subdominio}/clientes/sesion` con `{ credencial }` SHALL verificar la credencial en el servidor y responder 201 con un token opaco, su vencimiento a 30 días y el cliente. Con Google MUST comprobar la firma RS256 con las llaves publicadas por Google, el emisor, la audiencia, la vigencia y el correo verificado. Una credencial rechazada MUST responder 401 con `credencial-no-valida` sin crear nada. La base MUST guardar solo el resumen SHA-256 del token.

#### Scenario: Ingreso con Google
- **GIVEN** una credencial de Google firmada con una llave publicada, para el `clienteId` de la API y con el correo verificado
- **WHEN** Valeria ingresa en `dulce-portal` con esa credencial
- **THEN** la API responde 201 con el token y su nombre, y la base guarda el cliente y solo el resumen del token

#### Scenario: Credencial de Google rechazada
- **GIVEN** credenciales de Google de otra audiencia, vencidas, con la firma alterada o con el correo sin verificar
- **WHEN** se intenta ingresar con cada una
- **THEN** la API responde 401 con `credencial-no-valida` y no crea clientes ni sesiones

#### Scenario: Cliente que vuelve
- **GIVEN** Valeria con una cuenta en `dulce-portal`
- **WHEN** vuelve a ingresar con la misma cuenta de Google y otra foto
- **THEN** la API conserva su cliente y actualiza su foto y su último ingreso

#### Scenario: Misma cuenta en otro negocio
- **GIVEN** Valeria con una cuenta y un pedido en `dulce-portal`
- **WHEN** ingresa en `cafe-alameda` con la misma cuenta de Google
- **THEN** `cafe-alameda` crea otro cliente y su historial no incluye el pedido de `dulce-portal`

### Requirement: Sesión del cliente
`GET /api/v1/negocios/{subdominio}/clientes/sesion` con `Authorization: Bearer <token>` SHALL responder 200 con el cliente de una sesión vigente. `DELETE` sobre la misma ruta MUST revocarla y responder 204. Una sesión vencida, revocada o de otro negocio MUST responder 401 con `sesion-no-valida`.

#### Scenario: Sesión del cliente vigente
- **GIVEN** Valeria con una sesión vigente en `dulce-portal`
- **WHEN** consulta su sesión
- **THEN** la respuesta es 200 con su nombre, su correo y el vencimiento

#### Scenario: Sesión del cliente cerrada
- **GIVEN** Valeria con una sesión vigente
- **WHEN** la cierra con `DELETE` y vuelve a consultarla
- **THEN** el cierre responde 204 y la consulta responde 401 con `sesion-no-valida`

#### Scenario: Sesión de cliente de otro negocio
- **GIVEN** una sesión de cliente de `dulce-portal`
- **WHEN** se usa en `cafe-alameda`
- **THEN** la respuesta es 401 con `sesion-no-valida`

### Requirement: Mis pedidos
`GET /api/v1/negocios/{subdominio}/clientes/sesion/pedidos` SHALL responder con los últimos 20 pedidos del cliente en ese negocio, del más reciente al más antiguo, con número, estado, consumo, mesa, total, líneas y clave de seguimiento.

#### Scenario: Historial del cliente
- **GIVEN** dos pedidos de Valeria y uno de Diego en `dulce-portal`
- **WHEN** Valeria consulta sus pedidos
- **THEN** recibe solo sus dos pedidos, el más reciente primero, cada uno con su clave de seguimiento
