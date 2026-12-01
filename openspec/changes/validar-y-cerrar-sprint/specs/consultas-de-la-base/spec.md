# Spec Delta

## Purpose

Asegurar que las consultas que la API envía a PostgreSQL se resuelven con índices y no recorren completas las tablas de datos de negocio a medida que crecen.

## ADDED Requirements

### Requirement: Consultas de la API con índice
Una prueba SHALL registrar las consultas que la API envía a PostgreSQL durante los recorridos de pedido, cocina, caja, catálogo y stock. Luego SHALL revisar el plan genérico de cada una con el rol de aplicación. MUST fallar si alguna recorre completa una tabla de datos de negocio, salvo las tablas listadas en la prueba con su motivo.

#### Scenario: Consultas de la API con índice
- **GIVEN** los recorridos de integración de pedido, cocina, caja, catálogo y stock
- **WHEN** se revisan los planes de sus consultas
- **THEN** ninguna recorre completa una tabla de datos de negocio fuera de las excepciones justificadas

#### Scenario: Consulta sin índice detectada
- **GIVEN** una consulta de pedidos filtrada por una columna sin índice
- **WHEN** se revisa su plan
- **THEN** la revisión la informa con su tabla y su texto
