# turno-de-caja Specification

## Purpose

Controlar el efectivo de la caja por turno, desde el fondo inicial hasta el arqueo del cierre.

## Requirements

### Requirement: Apertura del turno
`POST /api/v1/negocios/{subdominio}/caja/turno` con el fondo inicial en céntimos SHALL abrir el turno de caja del negocio y responder 201. El negocio MUST tener un solo turno abierto: si ya hay uno, la API responde 409 con `turno-abierto`. Las rutas del turno MUST exigir el permiso `turno-y-arqueo` y responder 403 con `permiso-denegado` a otro rol.

#### Scenario: Apertura del turno
- **GIVEN** Dulce Portal sin turno abierto y Luis con rol `caja`
- **WHEN** Luis abre el turno con un fondo de S/ 100.00
- **THEN** la API responde 201 y el turno muestra el fondo y S/ 100.00 de efectivo esperado

#### Scenario: Turno ya abierto
- **GIVEN** un turno abierto por Luis
- **WHEN** Ana intenta abrir otro
- **THEN** la API responde 409 con `turno-abierto`

#### Scenario: Turno sin permiso de caja
- **GIVEN** María con rol `preparacion`
- **WHEN** consulta el turno de caja
- **THEN** la API responde 403 con `permiso-denegado`

### Requirement: Resumen del turno
`GET /api/v1/negocios/{subdominio}/caja/turno` SHALL responder 200 con el turno abierto, o con `null` si no hay, con su fondo, sus cobros, el total por medio de pago, los ingresos y retiros, y el efectivo esperado: fondo más efectivo cobrado más ingresos menos retiros. El efectivo cobrado MUST contar la parte en efectivo de cada cobro, sin el vuelto.

#### Scenario: Efectivo esperado del turno
- **GIVEN** un turno con fondo de S/ 100.00, un cobro de S/ 30.00 en efectivo con S/ 50.00 recibidos y un retiro de S/ 20.00
- **WHEN** Luis consulta el turno
- **THEN** el efectivo cobrado es S/ 30.00 y el efectivo esperado S/ 110.00

### Requirement: Ingresos y retiros de efectivo
`POST /api/v1/negocios/{subdominio}/caja/turno/movimientos` SHALL registrar un ingreso o un retiro de efectivo con su monto, concepto y autor, y responder 201. Sin turno abierto MUST responder 409 con `turno-cerrado`, y un retiro mayor que el efectivo esperado MUST responder 422 con `efectivo-insuficiente`.

#### Scenario: Retiro de efectivo registrado
- **GIVEN** un turno con S/ 100.00 de efectivo esperado
- **WHEN** Luis retira S/ 40.00 con el concepto «Compra de hielo»
- **THEN** la API responde 201 y el efectivo esperado baja a S/ 60.00

#### Scenario: Retiro mayor que el efectivo
- **GIVEN** un turno con S/ 60.00 de efectivo esperado
- **WHEN** Luis intenta retirar S/ 80.00
- **THEN** la API responde 422 con `efectivo-insuficiente` y el turno no cambia

### Requirement: Cierre con arqueo
`POST /api/v1/negocios/{subdominio}/caja/turno/cierre` con el efectivo contado SHALL cerrar el turno y responder 200 con el arqueo: efectivo esperado, contado, diferencia y total por medio. Si la diferencia no es cero, MUST exigir una observación o responder 422 con `observacion-requerida`. El arqueo MUST conservarse tal como se cerró.

#### Scenario: Cierre con el arqueo cuadrado
- **GIVEN** un turno con S/ 130.00 de efectivo esperado
- **WHEN** Luis lo cierra con S/ 130.00 contados
- **THEN** la API responde 200 con una diferencia de S/ 0.00 y el negocio queda sin turno abierto

#### Scenario: Cierre con diferencia
- **GIVEN** un turno con S/ 130.00 de efectivo esperado
- **WHEN** Luis lo cierra con S/ 125.00 sin observación, y después con la observación «Vuelto mal entregado»
- **THEN** la primera respuesta es 422 con `observacion-requerida`, y la segunda 200 con una diferencia de −S/ 5.00 y la observación guardada

### Requirement: Cobros y cierre sin cruzarse
El cierre y cada cobro SHALL bloquear el turno abierto. Un cobro MUST quedar en el arqueo de su turno o ser rechazado con 409 `turno-cerrado`, nunca fuera de los dos.

#### Scenario: Cobro durante el cierre
- **GIVEN** un turno abierto y una cuenta por cobrar
- **WHEN** Luis cobra la cuenta mientras Ana cierra el turno, en 20 rondas
- **THEN** en cada ronda el cobro aparece en el arqueo o fue rechazado con `turno-cerrado`
