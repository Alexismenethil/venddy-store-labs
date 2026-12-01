# integracion-continua Specification

## Purpose

Detectar especificaciones inválidas, errores de tipos o de estilo, pruebas fallidas y escenarios sin prueba en cambios destinados a `main`. La imagen de la API se construye cuando todas las comprobaciones aprueban (AC10, EQ10).

## Requirements

### Requirement: Comprobaciones en cada cambio
Cada push y pull request hacia `main` SHALL ejecutar la validación estricta de especificaciones. En el backend y en el frontend SHALL ejecutar la revisión de tipos, el lint y la suite de pruebas con cobertura, y en el frontend también la compilación. Contra la API con la semilla, SHALL ejecutar la colección de Newman y los recorridos de la carta en un navegador. MUST NOT reportar como exitoso un paso fallido.

#### Scenario: Disparadores del flujo
- **WHEN** se revisa la configuración de integración continua
- **THEN** el flujo se ejecuta en cada push y pull request hacia `main`

#### Scenario: Fallas visibles
- **WHEN** se revisa la configuración de integración continua
- **THEN** ningún paso tolera fallas

#### Scenario: Frontend verificado
- **WHEN** se revisa la configuración de integración continua
- **THEN** un trabajo del frontend revisa tipos, ejecuta Biome y las pruebas con cobertura y compila la aplicación

#### Scenario: Recorridos de la carta verificados
- **WHEN** se revisa la configuración de integración continua
- **THEN** un trabajo levanta PostgreSQL, aplica el esquema y la semilla e inicia la API y la web compilada
- **AND** ejecuta la colección de Newman, Playwright y Lighthouse

#### Scenario: Cobertura visible en cada ejecución
- **WHEN** se revisa la configuración de integración continua
- **THEN** el backend y el frontend publican su cobertura como artefacto y su resumen en la página de la ejecución

### Requirement: Imagen después de las comprobaciones
El flujo SHALL construir la imagen de la API solo después de que aprueben la validación de especificaciones, las comprobaciones de backend y frontend y los recorridos de la carta.

#### Scenario: Imagen condicionada
- **WHEN** se revisa la configuración de integración continua
- **THEN** la construcción de la imagen depende de los trabajos de especificaciones, backend, frontend y recorridos

### Requirement: Cobertura mínima
La suite de la API SHALL fallar si su cobertura baja de 80 % en líneas, funciones, ramas o sentencias. La del frontend SHALL fallar si baja de 80 % en líneas, ramas o sentencias. Ninguna cuenta el código generado.

#### Scenario: Umbral de cobertura
- **WHEN** se revisa la configuración de la suite de pruebas
- **THEN** exige al menos 80 % en líneas, funciones, ramas y sentencias

#### Scenario: Umbral de cobertura del frontend
- **WHEN** se revisa la configuración de pruebas del frontend
- **THEN** exige al menos 80 % en líneas, ramas y sentencias, sin contar los tipos generados del contrato

### Requirement: Escenarios con prueba
Cada escenario de las especificaciones SHALL tener una prueba automatizada con el mismo nombre en Jest, en Playwright o como carpeta de la colección de Newman. La suite MUST fallar si falta alguna.

#### Scenario: Escenario sin prueba
- **GIVEN** una especificación con un escenario sin prueba del mismo nombre
- **WHEN** se revisa la trazabilidad
- **THEN** la revisión informa el escenario y su especificación

#### Scenario: Escenarios del repositorio cubiertos
- **WHEN** se revisa la trazabilidad de las especificaciones del proyecto
- **THEN** todos los escenarios tienen una prueba con el mismo nombre

#### Scenario: Escenario cubierto por la colección de la API
- **GIVEN** un escenario cuyo nombre coincide con una carpeta de la colección de Newman
- **WHEN** se revisa la trazabilidad
- **THEN** el escenario cuenta como cubierto
