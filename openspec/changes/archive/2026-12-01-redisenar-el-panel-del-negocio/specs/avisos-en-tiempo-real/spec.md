## REMOVED Requirements

### Requirement: Conexión autorizada
**Reason**: La caja ahora cambia la preparación, así que ningún rol del negocio queda fuera del canal.
**Migration**: La regla sigue en «Conexión autorizada por rol», con la caja unida a todas las estaciones.

## ADDED Requirements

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
