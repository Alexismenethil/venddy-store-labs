# pedido-web Specification

## Purpose

Permitir al comensal armar y enviar su pedido desde la carta de su mesa, y reintentarlo sin duplicarlo cuando la red falla.

## Requirements

### Requirement: Mesa desde el código QR
La carta abierta con `#mesa=<token>` SHALL guardar el token en la sesión de la pestaña, quitarlo de la dirección y mostrar el nombre de la mesa. Sin una mesa válida, la carta MUST dejar ver los productos y armar el pedido, pero no enviarlo, y pedir que se escanee el código QR de la mesa.

#### Scenario: Mesa desde el código QR
- **GIVEN** el token de la Mesa 4 de `dulce-portal`
- **WHEN** se abre `http://dulce-portal.localhost:3000/#mesa=<token>`
- **THEN** la carta muestra «Mesa 4» y la dirección ya no contiene el token

#### Scenario: Carta sin mesa
- **GIVEN** la carta abierta sin token de mesa y un pedido con una línea
- **WHEN** se revisa el pedido
- **THEN** «Enviar pedido» no está disponible y se pide escanear el código QR de la mesa

#### Scenario: Código QR no válido
- **GIVEN** un token que la API no reconoce
- **WHEN** se abre la carta con ese token
- **THEN** la carta explica que el código QR ya no es válido y que se pida uno nuevo al personal

### Requirement: Pedido de la pestaña
Al agregar un producto, la web SHALL sumarlo al pedido de la pestaña y mostrar una barra con la cantidad de productos y el total tentativo. La barra abre la revisión del pedido, donde se cambian cantidades o se quitan líneas. El pedido MUST conservarse al recargar la pestaña.

#### Scenario: Barra del pedido
- **GIVEN** un pedido con 2 copas de 1500 céntimos y 1 crepe de 1600
- **WHEN** se muestra la carta
- **THEN** la barra dice «3 productos» y `S/ 46.00`

#### Scenario: Pedido conservado al recargar
- **GIVEN** un producto agregado al pedido
- **WHEN** se recarga la pestaña
- **THEN** la barra sigue mostrando ese producto y su total

### Requirement: Envío con reintento seguro
Al enviar, la web SHALL generar una clave de idempotencia para el contenido del pedido y reutilizarla en cada reintento mientras ese contenido no cambie; si cambia, MUST usar una clave nueva. Con 201 o 200, vacía el pedido y muestra su número. Con 422, marca las líneas rechazadas y conserva el pedido.

#### Scenario: Reintento tras perder la respuesta
- **GIVEN** un pedido cuya primera respuesta se pierde después de que la API lo registró
- **WHEN** el comensal pulsa «Reintentar»
- **THEN** la web muestra el número del pedido que la API registró en el primer intento

#### Scenario: Clave nueva al cambiar el pedido
- **GIVEN** un envío fallido
- **WHEN** el comensal cambia una cantidad y vuelve a enviar
- **THEN** la solicitud lleva otra clave de idempotencia

#### Scenario: Líneas rechazadas marcadas
- **GIVEN** una respuesta 422 con la línea de la torta sin stock suficiente
- **WHEN** termina el envío
- **THEN** esa línea muestra «Sin stock suficiente» y el pedido conserva todas sus líneas

### Requirement: Último paso del pedido
Antes de enviar, la hoja del pedido SHALL pedir el nombre y cómo se toma el pedido, «En la mesa» o «Para llevar», y mostrar el total. El nombre MUST llegar escrito si el comensal tiene cuenta o ya pidió en ese dispositivo. Con cuenta, el envío MUST incluir la cabecera `Sesion-De-Cliente`.

#### Scenario: Nombre y consumo antes de enviar
- **GIVEN** un pedido con una Copa Oreo en la Mesa 4
- **WHEN** el comensal toca «Continuar», escribe «Valeria», elige «Para llevar» y envía
- **THEN** la web envía el nombre «Valeria» y el consumo `llevar`

#### Scenario: Nombre recordado en el dispositivo
- **GIVEN** un pedido anterior a nombre de «Valeria» en ese dispositivo
- **WHEN** el comensal llega al último paso de un pedido nuevo
- **THEN** el nombre ya dice «Valeria» y se puede cambiar

#### Scenario: Pedido enviado con la cuenta
- **GIVEN** Valeria con sesión en la carta
- **WHEN** envía su pedido
- **THEN** el nombre sale de su cuenta y la web envía su sesión en `Sesion-De-Cliente`
