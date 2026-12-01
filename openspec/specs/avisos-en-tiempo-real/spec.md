# avisos-en-tiempo-real Specification

## Purpose

Avisar por Socket.IO, solo a las estaciones autorizadas, los cambios ya confirmados, sin que el aviso sea la única forma de enterarse.

## Requirements

### Requirement: Aviso solo a sus estaciones
Después de confirmar un pedido o un cambio de comanda, la API SHALL emitir `comanda:nueva` o `comanda:actualizada` solo a la sala de la estación de cada comanda, con `comandaId`, `pedidoId`, `numero` y el estado de la comanda. Los avisos MUST NOT llevar líneas ni importes, y un fallo del canal MUST NOT deshacer la operación ni cambiar su respuesta.

#### Scenario: Aviso solo a la estación del pedido
- **GIVEN** las pantallas de María, en Cocina, y de Jorge, en Barra, conectadas
- **WHEN** se registra un pedido con solo un Crepe de fresa
- **THEN** la pantalla de María recibe `comanda:nueva` y la de Jorge no recibe ningún aviso

#### Scenario: Aviso al cambiar una comanda
- **GIVEN** las pantallas de María y de Ana conectadas
- **WHEN** María marca lista una comanda de Cocina
- **THEN** las dos pantallas reciben `comanda:actualizada` con el estado `lista`

#### Scenario: Fallo del canal sin perder el cambio
- **GIVEN** un canal que falla al emitir
- **WHEN** María marca lista una comanda
- **THEN** la API responde 200 y la comanda queda lista en PostgreSQL

### Requirement: Conexiones revisadas cada 30 s
Cada 30 s el servidor SHALL volver a comprobar la sesión, el permiso y las estaciones de cada conexión. MUST desconectar la que ya no es válida y actualizar las salas de la que cambió de estaciones.

#### Scenario: Pantalla desconectada al revocar
- **GIVEN** la pantalla de María conectada
- **WHEN** Ana cierra las sesiones de María y pasa una revisión
- **THEN** el servidor desconecta esa pantalla

#### Scenario: Estación nueva sin reconectar
- **GIVEN** la pantalla de Jorge conectada solo a Barra
- **WHEN** Ana le asigna Cocina y pasa una revisión
- **THEN** la pantalla de Jorge recibe los avisos de Cocina sin reconectarse

### Requirement: Aviso de una comanda anulada o cambiada
Después de confirmar una anulación o un retiro de unidades, la API SHALL emitir `comanda:actualizada` a la sala de cada estación afectada, con el estado `anulada` si la comanda quedó sin unidades o con su estado actual si solo cambió.

#### Scenario: Aviso al anular un pedido
- **GIVEN** la pantalla de María conectada y un pedido con una comanda en Cocina
- **WHEN** Luis anula el pedido
- **THEN** la pantalla de María recibe `comanda:actualizada` con el estado `anulada`

### Requirement: Conexión autorizada por rol
El servidor Socket.IO de la API SHALL aceptar una conexión solo con `auth.subdominio` y `auth.token` de una sesión vigente de ese negocio cuyo rol tenga `cambiar-preparacion`, y unirla a las salas de sus estaciones activas. Si no, MUST rechazarla con `sesion-no-valida` o `permiso-denegado` en el error de conexión. El servidor MUST NOT atender eventos que envíe el cliente.

#### Scenario: Conexión de la cocina
- **GIVEN** María con una sesión vigente
- **WHEN** su pantalla se conecta al canal
- **THEN** el servidor acepta la conexión y la une a la sala de Cocina

#### Scenario: Conexión con una sesión revocada
- **GIVEN** un token cuya sesión ya se cerró
- **WHEN** la pantalla se conecta con ese token
- **THEN** el servidor la rechaza con `sesion-no-valida`

#### Scenario: Conexión de la caja a todas las estaciones
- **GIVEN** Luis con rol `caja`, una sesión vigente y un negocio con Cocina y Barra
- **WHEN** se conecta al canal y se registra un pedido para la Barra
- **THEN** el servidor acepta la conexión y Luis recibe el aviso de la Barra
