## ADDED Requirements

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
