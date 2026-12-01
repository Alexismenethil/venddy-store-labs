## ADDED Requirements

### Requirement: Nombre y consumo del pedido
`POST /api/v1/negocios/{subdominio}/pedidos` SHALL exigir `cliente.nombre`, de 2 a 40 caracteres sin contar los espacios de los extremos, y `consumo` con `mesa` o `llevar`, y guardarlos con el pedido. Un nombre vacío o un consumo distinto MUST responder 400 con `solicitud-invalida` sin registrar nada. El nombre y el consumo MUST formar parte del contenido que protege la clave de idempotencia.

#### Scenario: Pedido con nombre para llevar
- **GIVEN** la Mesa 4 de `dulce-portal`
- **WHEN** pide una Copa Oreo a nombre de «Valeria» con consumo `llevar`
- **THEN** la API responde 201 con `cliente.nombre` «Valeria» y `consumo` `llevar`, y el seguimiento los devuelve igual

#### Scenario: Pedido sin nombre
- **GIVEN** un pedido válido de la Mesa 4
- **WHEN** se envía sin nombre, con un nombre de espacios o con el consumo `delivery`
- **THEN** la API responde 400 con `solicitud-invalida` y no registra el pedido

### Requirement: Pedido en la cuenta del cliente
Con la cabecera `Sesion-De-Cliente` de una sesión vigente del mismo negocio, el pedido SHALL quedar en la cuenta del cliente. Una sesión vencida o desconocida MUST NOT impedir el pedido: se registra sin cuenta.

#### Scenario: Pedido en la cuenta del cliente
- **GIVEN** Valeria con una sesión vigente en `dulce-portal`
- **WHEN** pide desde la Mesa 4 con su sesión
- **THEN** el pedido queda en su cuenta y aparece en sus pedidos

#### Scenario: Sesión vencida al pedir
- **GIVEN** una sesión de cliente vencida
- **WHEN** se pide con esa sesión
- **THEN** la API responde 201 y el pedido queda sin cuenta, con el nombre enviado
