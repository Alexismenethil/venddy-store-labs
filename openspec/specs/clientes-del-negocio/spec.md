# clientes-del-negocio Specification

## Purpose

Mostrar al administrador quiénes son los clientes con cuenta de su negocio, cuánto vuelven y cuánto compran.

## Requirements

### Requirement: Clientes del negocio
`GET /api/v1/negocios/{subdominio}/clientes` SHALL responder 200 con los clientes del negocio y, por cada uno, sus pedidos no anulados, el gasto, los pedidos de los últimos 30 días y su último pedido, ordenados por pedidos recientes. Un resumen MUST contar los clientes, los nuevos de los últimos 30 días y los frecuentes. Solo quien tiene `consultar-clientes` MUST acceder.

#### Scenario: Clientes con sus pedidos
- **GIVEN** Valeria con tres pedidos, uno anulado, y Diego con uno
- **WHEN** Ana consulta los clientes de `dulce-portal`
- **THEN** Valeria aparece primero con dos pedidos y su gasto, y el resumen cuenta dos clientes

#### Scenario: Clientes sin permiso
- **GIVEN** Luis con rol `caja`
- **WHEN** consulta los clientes de `dulce-portal`
- **THEN** la respuesta es 403 con `permiso-denegado`

### Requirement: Búsqueda de clientes
Con `buscar`, la lista SHALL incluir solo los clientes cuyo nombre o correo contiene ese texto, sin distinguir mayúsculas.

#### Scenario: Búsqueda de clientes
- **GIVEN** Valeria y Diego con cuenta en `dulce-portal`
- **WHEN** Ana busca «VALE»
- **THEN** la lista trae solo a Valeria

### Requirement: Cliente frecuente
Un cliente SHALL ser frecuente cuando tiene tres o más pedidos no anulados en los últimos 30 días.

#### Scenario: Cliente frecuente
- **GIVEN** Valeria con tres pedidos esta semana y Diego con dos
- **WHEN** Ana consulta los clientes
- **THEN** Valeria está marcada como frecuente y Diego no
