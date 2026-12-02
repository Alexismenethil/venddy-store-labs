# datos-de-demostracion Specification

## Purpose

Dar a la base local y a la de demostración un historial de ventas ficticio y creíble, para que el panel, los reportes y las cuentas de prueba se vean como en un negocio que ya opera.

## Requirements

### Requirement: Historial de ventas de demostración
`npm run semilla` SHALL agregar a cada negocio de demostración 35 días de ventas ficticias, antes de hoy: un turno de caja cerrado por día y pedidos entregados y cobrados con productos de su carta, varios medios de pago y más ventas al mediodía, en la tarde y los fines de semana. Parte de los pedidos MUST pertenecer a clientes de prueba con correo `.test`. El historial MUST sembrarse una sola vez por negocio y MUST respetar la numeración de pedidos y notas.

#### Scenario: Historial de ventas de demostración
- **GIVEN** la base de pruebas con la semilla aplicada
- **WHEN** se siembra el historial
- **THEN** el reporte de los últimos 30 días de `dulce-portal` tiene ventas en casi todos los días, con más de un medio de pago, y hay clientes con pedidos

#### Scenario: Historial sembrado una sola vez
- **GIVEN** el historial ya sembrado
- **WHEN** se siembra otra vez
- **THEN** la cantidad de pedidos y cobros no cambia
