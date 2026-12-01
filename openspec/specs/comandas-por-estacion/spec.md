# comandas-por-estacion Specification

## Purpose

Repartir cada pedido confirmado en comandas, una por estación, dentro de la misma transacción que lo registra.

## Requirements

### Requirement: Una comanda por estación
Al registrar un pedido, la API SHALL crear en la misma transacción una comanda `pendiente` por cada estación que prepara alguna de sus líneas, según la sección de cada producto. Cada línea MUST guardar su estación y la foto del producto. Un pedido rechazado MUST NOT dejar comandas, y un reintento con la misma clave MUST devolver el pedido sin crear comandas nuevas.

#### Scenario: Pedido repartido entre dos estaciones
- **GIVEN** Cocina, que prepara Crepes dulces, y Barra, que prepara Bebidas
- **WHEN** se registra un pedido con un Crepe de fresa y un Jugo de mango
- **THEN** el pedido tiene dos comandas pendientes: la de Cocina con el crepe y la de Barra con el jugo

#### Scenario: Reintento sin comandas repetidas
- **GIVEN** un pedido registrado en dos estaciones con su clave de idempotencia
- **WHEN** se reintenta con la misma clave y el mismo contenido
- **THEN** la API responde 200 y el pedido sigue con dos comandas

#### Scenario: Pedido rechazado sin comandas
- **GIVEN** un pedido con una línea sin stock suficiente
- **WHEN** la API lo rechaza con 422
- **THEN** la cantidad de comandas del negocio en PostgreSQL no cambia

### Requirement: Estación principal para lo no asignado
Una sección sin estación asignada SHALL prepararse en la estación principal del negocio, la activa de menor orden. Todo negocio MUST conservar al menos una estación activa.

#### Scenario: Sección sin estación
- **GIVEN** la sección Salados sin estación asignada y Cocina como estación principal
- **WHEN** se registra un pedido con un Crepe de pollo
- **THEN** su comanda queda en Cocina

### Requirement: Nombre y consumo en la comanda
Cada comanda del tablero SHALL incluir el nombre del cliente y el consumo de su pedido.

#### Scenario: Comanda con nombre y consumo
- **GIVEN** un pedido de la Mesa 4 a nombre de «Valeria» para llevar
- **WHEN** la cocina consulta su tablero
- **THEN** la comanda trae «Valeria» y el consumo `llevar`
