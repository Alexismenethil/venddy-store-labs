# caja-web Specification

## Purpose

Dar a la caja una pantalla en la web para operar el turno, cobrar, imprimir notas y corregir pedidos.

## Requirements

### Requirement: Turno en la web
La vista Caja SHALL pedir el fondo inicial cuando no hay turno, mostrar el resumen del turno abierto, registrar ingresos y retiros, y cerrar con arqueo mostrando el efectivo esperado, el contado y la diferencia mientras se escribe. Con diferencia, MUST pedir la observación antes de enviar el cierre.

#### Scenario: Apertura del turno en la web
- **GIVEN** Luis en la vista Caja sin turno abierto
- **WHEN** escribe un fondo de S/ 100.00 y abre el turno
- **THEN** la web envía la apertura y muestra el turno con S/ 100.00 de efectivo esperado

#### Scenario: Arqueo con diferencia en la web
- **GIVEN** un turno con S/ 130.00 de efectivo esperado
- **WHEN** Luis escribe S/ 125.00 contados
- **THEN** la web muestra una diferencia de −S/ 5.00 y no deja cerrar hasta escribir la observación

### Requirement: Cuentas y cobro en la web
La vista Caja SHALL listar las cuentas por mesa, mostrar el detalle de la elegida y cobrarla con un medio o con varios, mostrando el vuelto del efectivo y lo que falta por cubrir. MUST releer las cuentas cada 25 s mientras está visible y después de cada operación, y enviar cada cobro con una clave de idempotencia que se conserva al reintentar.

#### Scenario: Cobro mixto desde la web
- **GIVEN** Luis en la vista Caja de Café Alameda con un turno abierto y una cuenta por cobrar
- **WHEN** la cobra con una parte por Yape y el resto en efectivo
- **THEN** la cuenta sale de la lista y la web muestra la nota de venta con los dos pagos

#### Scenario: Vuelto en efectivo
- **GIVEN** una cuenta de S/ 32.00 en la hoja de cobro
- **WHEN** Luis elige efectivo y escribe S/ 50.00 recibidos
- **THEN** la web muestra un vuelto de S/ 18.00 y deja cobrar

#### Scenario: Cuenta nueva sin recargar
- **GIVEN** la vista Caja abierta
- **WHEN** llega un pedido de otra mesa y pasan 25 s
- **THEN** su cuenta aparece en la lista sin recargar la página

### Requirement: Nota en la web
Después de cobrar, la vista Caja SHALL mostrar la nota de venta interna con su leyenda y un botón «Imprimir» que imprime solo la nota en 80 mm. Desde los cobros del turno MUST poder abrirse y reimprimirse cada nota.

#### Scenario: Nota reimpresa desde los cobros del turno
- **GIVEN** un cobro del turno
- **WHEN** Luis abre los cobros del turno y elige «Reimprimir»
- **THEN** la web muestra la misma nota y abre la impresión

### Requirement: Anulación y retiro en la web
El detalle de una cuenta SHALL permitir anular un pedido y quitar unidades de una línea, con un motivo de al menos 10 caracteres y una confirmación, y MUST mostrar el problema que devuelva la API.

#### Scenario: Anulación con motivo desde la web
- **GIVEN** Luis en el detalle de la cuenta de la Mesa 4
- **WHEN** anula un pedido con un motivo de 5 caracteres, y después con «El cliente se retiró»
- **THEN** la web no llama a la API con el motivo corto, y con el válido envía la anulación después de confirmar

#### Scenario: Unidades quitadas desde la web
- **GIVEN** una línea con dos Tortas de chocolate en el detalle de la cuenta
- **WHEN** Luis la deja en una con un motivo y confirma
- **THEN** la web envía la cantidad nueva y muestra el total actualizado

### Requirement: Quién pide en la caja
La cuenta en la vista Caja SHALL mostrar el nombre de cada pedido y la marca «Para llevar» cuando corresponde.

#### Scenario: Cuenta para llevar en la caja
- **GIVEN** la cuenta de la Mesa 4 con un pedido de «Valeria» para llevar
- **WHEN** Luis la abre
- **THEN** ve «Valeria» y «Para llevar» en ese pedido

### Requirement: Medios de pago con su logo
Cada medio de pago SHALL mostrarse con su logo o su imagen (efectivo, Yape, Plin, tarjeta y transferencia) en la hoja de cobro, la nota de venta y los cobros del turno. La imagen MUST ser decorativa y el nombre del medio MUST seguir visible o como nombre accesible.

#### Scenario: Medios de pago con su logo
- **GIVEN** la hoja de cobro de una cuenta
- **WHEN** Luis ve los medios de pago
- **THEN** cada botón muestra el logo de su medio y se nombra Efectivo, Yape, Plin, Tarjeta o Transferencia
