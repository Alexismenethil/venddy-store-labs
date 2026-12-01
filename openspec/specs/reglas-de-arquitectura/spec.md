# reglas-de-arquitectura Specification

## Purpose

Hacer cumplir de forma automática el monolito modular con Clean Architecture (ADR-001, ADR-002): el núcleo no depende de detalles, la presentación no accede a datos y los módulos colaboran solo por su API pública.

## Requirements

### Requirement: Núcleo independiente
El código de `dominio` SHALL importar solo dominio. El de `aplicacion` SHALL importar solo dominio, aplicación y las API públicas de otros módulos. Ambas capas MUST NOT importar paquetes externos ni módulos de la plataforma de ejecución.

#### Scenario: Dominio importa un paquete externo
- **GIVEN** un archivo de dominio que importa un framework web
- **WHEN** se revisa la arquitectura
- **THEN** la revisión informa la violación con el archivo y la importación

#### Scenario: Aplicación importa infraestructura
- **GIVEN** un caso de uso que importa un archivo de infraestructura
- **WHEN** se revisa la arquitectura
- **THEN** la revisión informa la violación

### Requirement: Presentación sin acceso a datos
El código de `presentacion` MUST NOT importar `infraestructura` ni clientes de base de datos.

#### Scenario: Presentación importa el cliente de base de datos
- **GIVEN** un archivo de presentación que importa el cliente de PostgreSQL
- **WHEN** se revisa la arquitectura
- **THEN** la revisión informa la violación

### Requirement: Módulos por su API pública
Un módulo SHALL usar a otro solo a través de su archivo índice, que MUST exportar únicamente elementos públicos de dominio y aplicación. El código de `compartido` MUST NOT depender de ningún módulo.

#### Scenario: Importación interna de otro módulo
- **GIVEN** un caso de uso de pedidos que importa una entidad interna de catálogo
- **WHEN** se revisa la arquitectura
- **THEN** la revisión informa la violación

#### Scenario: Importación por la API pública
- **GIVEN** un caso de uso de pedidos que importa el archivo índice de catálogo
- **WHEN** se revisa la arquitectura
- **THEN** la revisión no informa violaciones

#### Scenario: Compartido depende de un módulo
- **GIVEN** un archivo de `compartido` que importa un módulo de negocio
- **WHEN** se revisa la arquitectura
- **THEN** la revisión informa la violación

### Requirement: Archivos pequeños
Ningún archivo de código fuente de la API SHALL superar 300 líneas.

#### Scenario: Archivo extenso
- **GIVEN** un archivo de 301 líneas
- **WHEN** se revisa la arquitectura
- **THEN** la revisión informa el archivo y su cantidad de líneas

### Requirement: Código del repositorio conforme
El código fuente de la API SHALL cumplir todas las reglas de arquitectura en cada ejecución de la suite de pruebas.

#### Scenario: Revisión del código actual
- **WHEN** se revisa la arquitectura de `backend/src`
- **THEN** la revisión no informa violaciones
