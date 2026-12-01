# aislamiento-por-negocio Specification

## Purpose

Garantizar en la propia base de datos que ningún negocio vea, cambie ni cree datos de otro, aunque el código de la aplicación cometa un error de filtrado.

## Requirements

### Requirement: RLS forzado en los datos de negocio
Toda tabla que guarde datos de un negocio, identificada por su columna `negocio_id`, MUST tener seguridad por filas habilitada y forzada, con una política que limite la lectura y la escritura al negocio del contexto.

#### Scenario: Tablas de negocio con RLS forzado
- **WHEN** se revisa el catálogo de PostgreSQL
- **THEN** el 100 % de las tablas con `negocio_id` tiene seguridad por filas habilitada y forzada, y al menos una política

### Requirement: Contexto de negocio por solicitud
La API SHALL leer y escribir datos de negocio dentro de una transacción que fija el negocio del contexto. Sin contexto, el rol de aplicación MUST NOT ver ninguna fila de negocio. Con el contexto de un negocio, MUST NOT leer, cambiar ni crear filas de otro.

#### Scenario: Consulta sin contexto de negocio
- **GIVEN** productos de dos negocios
- **WHEN** el rol de aplicación los consulta sin contexto de negocio
- **THEN** no obtiene ninguna fila

#### Scenario: Acceso cruzado rechazado
- **GIVEN** el contexto del negocio A y un producto del negocio B
- **WHEN** intenta leer ese producto, cambiarlo y crear otro a nombre de B
- **THEN** no lee ninguna fila, el cambio afecta 0 filas y la creación se rechaza

#### Scenario: Carta sin datos de otro negocio
- **GIVEN** dos negocios con secciones y productos propios
- **WHEN** se consulta la carta del primero
- **THEN** la carta solo contiene secciones y productos del primero
