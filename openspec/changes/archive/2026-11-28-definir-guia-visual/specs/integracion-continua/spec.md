# Spec Delta

## MODIFIED Requirements

### Requirement: Comprobaciones en cada cambio
Cada push y pull request hacia `main` SHALL ejecutar la validación estricta de especificaciones y, en el backend y en el frontend, la revisión de tipos, el lint y la suite de pruebas, con cobertura en el backend y compilación en el frontend; MUST NOT reportar como exitoso un paso fallido.

#### Scenario: Disparadores del flujo
- **WHEN** se revisa la configuración de integración continua
- **THEN** el flujo se ejecuta en cada push y pull request hacia `main`

#### Scenario: Fallas visibles
- **WHEN** se revisa la configuración de integración continua
- **THEN** ningún paso tolera fallas

#### Scenario: Frontend verificado
- **WHEN** se revisa la configuración de integración continua
- **THEN** un trabajo del frontend revisa tipos, ejecuta Biome y las pruebas y compila la aplicación

### Requirement: Imagen después de las comprobaciones
El flujo SHALL construir la imagen de la API solo después de que aprueben la validación de especificaciones y las comprobaciones de backend y frontend.

#### Scenario: Imagen condicionada
- **WHEN** se revisa la configuración de integración continua
- **THEN** la construcción de la imagen depende de los trabajos de especificaciones, backend y frontend
