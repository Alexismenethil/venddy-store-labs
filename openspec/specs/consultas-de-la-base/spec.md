# consultas-de-la-base Specification

## Purpose

Asegurar que las consultas que la API envía a PostgreSQL se resuelven con índices y no recorren tablas completas ni todos los datos de un negocio a medida que crecen.

## Requirements

### Requirement: Consultas de la API con índice
Una prueba SHALL registrar las consultas que la API envía a PostgreSQL, con sus parámetros, durante los recorridos de pedido, cocina, caja, catálogo, stock y reportes. Luego SHALL revisar el plan de cada una con el rol de aplicación sobre un negocio con volumen. MUST fallar si alguna recorre una tabla completa o, en una tabla que crece, todos los datos del negocio.

#### Scenario: Consultas de la API con índice
- **GIVEN** los recorridos de integración de pedido, cocina, caja, catálogo, stock y reportes
- **WHEN** se revisan los planes de sus consultas
- **THEN** ninguna recorre una tabla completa ni todos los datos del negocio en una tabla que crece

#### Scenario: Consulta sin índice detectada
- **GIVEN** una consulta de pedidos filtrada por una columna sin índice
- **WHEN** se revisa su plan
- **THEN** la revisión la informa con su tabla, su motivo y su texto
