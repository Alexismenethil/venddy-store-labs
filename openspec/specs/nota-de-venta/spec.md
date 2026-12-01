# nota-de-venta Specification

## Purpose

Entregar y reimprimir una nota de venta interna por cada cobro, sin presentarla como comprobante tributario.

## Requirements

### Requirement: Nota de venta interna
Cada cobro SHALL generar, en su misma transacción, una nota de venta interna con número correlativo por negocio (`NV-000001`), fecha, mesa, pedidos, líneas con su importe, total, pagos, efectivo recibido, vuelto y cajero. La nota MUST identificarse como documento interno sin validez tributaria, y MUST NOT presentarse como comprobante electrónico de SUNAT.

#### Scenario: Nota del cobro
- **GIVEN** un cobro mixto de la Mesa 4
- **WHEN** Luis consulta `GET /api/v1/negocios/{subdominio}/caja/cobros/{id}`
- **THEN** la API responde 200 con el número de nota, las líneas, los dos pagos, el cajero y la leyenda de nota interna

#### Scenario: Número de nota correlativo por negocio
- **GIVEN** dos cobros en Dulce Portal y uno en Café Alameda
- **WHEN** se consultan sus notas
- **THEN** Dulce Portal tiene `NV-000001` y `NV-000002`, y Café Alameda `NV-000001`

### Requirement: Cobros del turno para reimprimir
`GET /api/v1/negocios/{subdominio}/caja/cobros` SHALL responder 200 con los cobros del turno abierto o, si no hay, del último turno cerrado, del más reciente al más antiguo, con número de nota, mesa, total, medios y hora. Un cobro de otro negocio MUST responder 404 con `cobro-no-encontrado`.

#### Scenario: Cobros del turno
- **GIVEN** un turno con dos cobros
- **WHEN** Luis consulta los cobros
- **THEN** la API responde 200 con los dos, el más reciente primero

#### Scenario: Nota de otro negocio
- **GIVEN** un cobro de Café Alameda
- **WHEN** Luis lo consulta desde Dulce Portal
- **THEN** la API responde 404 con `cobro-no-encontrado`
