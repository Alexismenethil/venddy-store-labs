# clientes-del-negocio Specification

## Purpose

Mostrar al administrador quiénes son los clientes con cuenta de su negocio, cuánto vuelven y cuánto compran.

## Requirements

### Requirement: Clientes del negocio
`GET /api/v1/negocios/{subdominio}/clientes` SHALL responder 200 con una página de clientes del negocio, ordenados por su último ingreso, y por cada uno sus pedidos no anulados, el gasto, los pedidos de los últimos 30 días y su último pedido. La respuesta MUST incluir un resumen con los clientes, los nuevos de los últimos 30 días y los frecuentes, y hasta tres destacados: los que más pedidos hicieron en los últimos 30 días. Solo quien tiene `consultar-clientes` MUST acceder.

#### Scenario: Clientes con sus pedidos
- **GIVEN** Valeria con tres pedidos, uno anulado, y Diego con uno
- **WHEN** Ana consulta los clientes de `dulce-portal`
- **THEN** Valeria aparece con dos pedidos y su gasto, encabeza los destacados y el resumen cuenta dos clientes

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

### Requirement: Clientes por páginas
La lista SHALL leerse y contarse en la base por páginas: `pagina` desde 1 (1 por defecto) y `tamano` de 1 a 50 (20 por defecto). La respuesta MUST incluir el número de página, el tamaño, el total de clientes que cumplen la búsqueda y el total de páginas. Un valor fuera de rango MUST responder 400 con `solicitud-invalida`.

#### Scenario: Clientes por páginas
- **GIVEN** 25 clientes con cuenta en `dulce-portal`
- **WHEN** Ana pide la página 3 con `tamano=10`
- **THEN** la respuesta trae 5 clientes, el total 25 y 3 páginas

#### Scenario: Página de clientes no válida
- **WHEN** Ana pide los clientes con `pagina=0`
- **THEN** la respuesta es 400 con `solicitud-invalida`
