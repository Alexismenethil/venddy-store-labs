# integracion-continua Specification

## Purpose

Detectar especificaciones inválidas, errores de tipos o de estilo, pruebas fallidas y escenarios sin prueba en cambios destinados a `main`. La imagen de la API se construye cuando todas las comprobaciones aprueban (AC10, EQ10).

## Requirements

### Requirement: Comprobaciones en cada cambio
Cada push y pull request hacia `main` SHALL ejecutar la validación estricta de especificaciones, la revisión de tipos, el lint y la suite de pruebas con cobertura, y MUST NOT reportar como exitoso un paso fallido.

#### Scenario: Disparadores del flujo
- **WHEN** se revisa la configuración de integración continua
- **THEN** el flujo se ejecuta en cada push y pull request hacia `main`

#### Scenario: Fallas visibles
- **WHEN** se revisa la configuración de integración continua
- **THEN** ningún paso tolera fallas

### Requirement: Imagen después de las comprobaciones
El flujo SHALL construir la imagen de la API solo después de que aprueben las especificaciones y las pruebas.

#### Scenario: Imagen condicionada
- **WHEN** se revisa la configuración de integración continua
- **THEN** la construcción de la imagen depende de las especificaciones y de las pruebas

### Requirement: Cobertura mínima
La suite SHALL fallar si la cobertura del código de la API baja de 80 % en líneas, funciones, ramas o sentencias, sin contar el código generado.

#### Scenario: Umbral de cobertura
- **WHEN** se revisa la configuración de la suite de pruebas
- **THEN** exige al menos 80 % en líneas, funciones, ramas y sentencias

### Requirement: Escenarios con prueba
Cada escenario de las especificaciones SHALL tener una prueba automatizada con el mismo nombre, y la suite MUST fallar si falta alguna.

#### Scenario: Escenario sin prueba
- **GIVEN** una especificación con un escenario sin prueba del mismo nombre
- **WHEN** se revisa la trazabilidad
- **THEN** la revisión informa el escenario y su especificación

#### Scenario: Escenarios del repositorio cubiertos
- **WHEN** se revisa la trazabilidad de las especificaciones del proyecto
- **THEN** todos los escenarios tienen una prueba con el mismo nombre
