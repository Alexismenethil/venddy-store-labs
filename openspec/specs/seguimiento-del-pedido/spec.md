# seguimiento-del-pedido Specification

## Purpose

Permitir al comensal, sin cuenta, ver el estado de sus pedidos y recuperarlo al volver a conectarse.

## Requirements

### Requirement: Estado con la clave de seguimiento
`GET /api/v1/negocios/{subdominio}/pedidos/{id}` con `Authorization: Bearer <clave de seguimiento>` SHALL responder 200 con número, estado, mesa, líneas y total. Una clave incorrecta, un pedido inexistente o uno de otro negocio MUST responder 404 con `pedido-no-encontrado`, igual en los tres casos. La clave MUST derivarse del pedido con HMAC-SHA256 y no guardarse.

#### Scenario: Estado con la clave de seguimiento
- **GIVEN** un pedido registrado y la clave de seguimiento de su respuesta
- **WHEN** se consulta el pedido con esa clave
- **THEN** la API responde 200 con su número, el estado `recibido` y el total

#### Scenario: Clave de seguimiento ajena
- **GIVEN** dos pedidos de mesas distintas
- **WHEN** se consulta el primero con la clave del segundo
- **THEN** la API responde 404 con `pedido-no-encontrado`

### Requirement: Mis pedidos en la web
La carta SHALL mostrar «Mis pedidos» con el número y el estado de los pedidos enviados desde ese navegador al negocio en las últimas 12 horas. MUST consultar de nuevo el estado al cargar la página, al recuperar la conexión y cada 25 s mientras la página está visible.

#### Scenario: Estado recuperado al recargar
- **GIVEN** un pedido enviado desde la carta
- **WHEN** se recarga la página
- **THEN** «Mis pedidos» muestra su número y el estado «Recibido»

#### Scenario: Estado al reconectar
- **GIVEN** «Mis pedidos» con un pedido y el navegador sin conexión
- **WHEN** el navegador recupera la conexión
- **THEN** la web consulta de nuevo el estado de ese pedido

### Requirement: Pedido anulado en Mis pedidos
«Mis pedidos» SHALL mostrar un pedido anulado con el estado «Anulado» y sin la barra de avance, y MUST NOT mostrar el motivo.

#### Scenario: Pedido anulado en Mis pedidos
- **GIVEN** un pedido de la pestaña que la API devuelve `anulado`
- **WHEN** «Mis pedidos» relee su estado
- **THEN** muestra «Anulado» y oculta la barra de avance
