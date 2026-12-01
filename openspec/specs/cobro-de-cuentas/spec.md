# cobro-de-cuentas Specification

## Purpose

Cobrar la cuenta de cada mesa con uno o varios medios de pago, sin cobrar dos veces ni un importe desactualizado.

## Requirements

### Requirement: Cuentas por mesa
`GET /api/v1/negocios/{subdominio}/caja/cuentas` SHALL responder 200 con los pedidos sin cobrar ni anular agrupados por mesa, de la cuenta más antigua a la más nueva, con número, estado, líneas y total de cada pedido, y el total de cada cuenta. Las rutas de cobro MUST exigir el permiso `cobrar-y-anular`.

#### Scenario: Cuentas por mesa
- **GIVEN** dos pedidos sin cobrar de la Mesa 4, uno de la Mesa 7 y uno ya cobrado
- **WHEN** Luis consulta las cuentas
- **THEN** ve dos cuentas: la Mesa 4 con sus dos pedidos y la suma de ambos, y la Mesa 7 con el suyo

### Requirement: Cobro con uno o varios medios
`POST /api/v1/negocios/{subdominio}/caja/cobros` SHALL cobrar en el turno abierto uno o más pedidos de una misma mesa y responder 201 con el cobro y su nota. Los pagos MUST usar medios distintos (efectivo, yape, plin, tarjeta o transferencia), cada uno mayor que cero, y sumar exactamente el total; el efectivo recibido MUST cubrir su parte y lo que sobra es el vuelto. Si no, la API responde 422 con `pagos-no-cuadran`.

#### Scenario: Cobro en efectivo con vuelto
- **GIVEN** un turno abierto y la cuenta de la Mesa 4 por S/ 32.00
- **WHEN** Luis la cobra en efectivo con S/ 50.00 recibidos
- **THEN** la API responde 201 con un vuelto de S/ 18.00 y los pedidos quedan cobrados

#### Scenario: Cobro mixto
- **GIVEN** un turno abierto y la cuenta de la Mesa 4 por S/ 32.00
- **WHEN** Luis la cobra con S/ 20.00 por Yape y S/ 12.00 en efectivo
- **THEN** la API responde 201 con los dos pagos y la nota de venta del cobro

#### Scenario: Pagos que no cuadran
- **GIVEN** la cuenta de la Mesa 4 por S/ 32.00
- **WHEN** Luis envía S/ 20.00 por Yape y S/ 10.00 en efectivo
- **THEN** la API responde 422 con `pagos-no-cuadran` y no registra ningún cobro

### Requirement: Cuenta vigente al cobrar
El cobro SHALL bloquear sus pedidos y comparar el total que envía la caja con el actual: si cambió, MUST responder 409 con `importe-cambiado`. Pedidos de mesas distintas MUST responder 422 con `cuenta-no-valida`; uno ya cobrado, 409 con `pedido-cobrado`; uno anulado, 409 con `pedido-anulado`; y sin turno abierto, 409 con `turno-cerrado`.

#### Scenario: Importe cambiado antes de cobrar
- **GIVEN** la caja con la cuenta de la Mesa 4 por S/ 32.00
- **WHEN** alguien retira una unidad de uno de sus pedidos y después Luis cobra los S/ 32.00
- **THEN** la API responde 409 con `importe-cambiado` y no registra el cobro

#### Scenario: Pedidos de mesas distintas
- **GIVEN** un pedido de la Mesa 4 y otro de la Mesa 7
- **WHEN** Luis los cobra juntos
- **THEN** la API responde 422 con `cuenta-no-valida`

#### Scenario: Pedido ya cobrado
- **GIVEN** un pedido cobrado
- **WHEN** Luis lo cobra de nuevo con otra clave
- **THEN** la API responde 409 con `pedido-cobrado`

#### Scenario: Cobro con el turno cerrado
- **GIVEN** Dulce Portal sin turno abierto
- **WHEN** Luis cobra una cuenta
- **THEN** la API responde 409 con `turno-cerrado`

### Requirement: Cobro idempotente
`POST /api/v1/negocios/{subdominio}/caja/cobros` MUST exigir `Idempotency-Key` con un UUID, única por negocio y vigente 24 horas. Con la misma clave y el mismo contenido, la API SHALL responder 200 con el mismo cobro y su nota, aunque el turno ya se haya cerrado; con otro contenido, MUST responder 409 con `clave-de-idempotencia-reutilizada`.

#### Scenario: Cobro repetido con la misma clave
- **GIVEN** un cobro registrado con una clave
- **WHEN** se reenvía con la misma clave y el mismo contenido
- **THEN** la API responde 200 con el mismo cobro y la misma nota, y sigue habiendo un solo cobro

#### Scenario: Mil reintentos del cobro
- **GIVEN** una clave y la cuenta de la Mesa 4
- **WHEN** se cobra 1 000 veces, con 50 cobros a la vez
- **THEN** existe un solo cobro con una sola nota, y todas las respuestas traen el mismo cobro

### Requirement: Nombres en la cuenta
Cada pedido de una cuenta por cobrar SHALL incluir el nombre del cliente y su consumo.

#### Scenario: Cuenta con los nombres de sus pedidos
- **GIVEN** la Mesa 4 con un pedido de «Valeria» para llevar y otro de «Diego» en la mesa
- **WHEN** la caja consulta las cuentas
- **THEN** la cuenta de la Mesa 4 trae los dos nombres con su consumo
