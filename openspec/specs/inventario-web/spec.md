# inventario-web Specification

## Purpose

Dar al administrador una vista Stock en la web para revisar sus existencias, ajustarlas y consultar su historial.

## Requirements

### Requirement: Stock en la web
La vista Stock SHALL listar los productos y toppings controlados con su foto y cantidad, con un filtro de agotados y pasos rápidos de una unidad que registran una entrada o una merma. MUST releer la lista después de cada ajuste y cada 25 s mientras está visible.

#### Scenario: Agotados en la vista Stock
- **GIVEN** la Torta de chocolate en 0 y las Fresas frescas en 100
- **WHEN** Ana elige el filtro Agotados
- **THEN** solo ve la Torta de chocolate

#### Scenario: Una unidad menos con un toque
- **GIVEN** las Fresas frescas en 100
- **WHEN** Ana toca «−1»
- **THEN** la web envía una merma de 1 con una clave nueva y muestra 99

### Requirement: Ajuste en la web
La hoja de ajuste SHALL ofrecer «Conté», «Llegó» y «Merma», en ese orden, con la cantidad, una nota opcional y la cantidad resultante antes de confirmar. MUST conservar la `Idempotency-Key` al reintentar y mostrar el problema que devuelva la API sin cerrar la hoja.

#### Scenario: Conteo desde la web
- **GIVEN** Ana en la vista Stock de Café Alameda
- **WHEN** cuenta 40 unidades del Shot de espresso
- **THEN** la vista muestra 40 y el historial suma un conteo de Ana

#### Scenario: Merma rechazada en la web
- **GIVEN** las Fresas frescas en 2
- **WHEN** Ana registra una merma de 3 y la API responde 422 con `stock-insuficiente`
- **THEN** la web muestra el aviso y conserva la hoja abierta con lo escrito

### Requirement: Historial en la web
La vista SHALL mostrar el historial de un artículo con tipo, cantidad con signo, nota, autor, hora y el pedido de origen, y MUST cargar los siguientes 50 al pedirlo.

#### Scenario: Historial en la web
- **GIVEN** la Torta de chocolate con una reserva del pedido N.º 7 y después una entrada de 8 de Ana
- **WHEN** Ana abre su historial
- **THEN** ve primero la entrada +8 de Ana y después la reserva −1 del pedido N.º 7
