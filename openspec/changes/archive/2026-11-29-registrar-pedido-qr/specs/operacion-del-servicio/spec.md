# Spec Delta

## MODIFIED Requirements

### Requirement: Configuración validada al iniciar
La API SHALL validar sus variables de entorno antes de atender solicitudes y SHALL detenerse con un mensaje que nombre cada variable inválida, sin mostrar su valor. En producción, `SECRETO_DE_SEGUIMIENTO` MUST existir y tener al menos 32 caracteres; en desarrollo y pruebas usa un valor local.

#### Scenario: Variable obligatoria ausente
- **GIVEN** un entorno sin `DATABASE_URL`
- **WHEN** la API lee su configuración
- **THEN** la lectura falla con un mensaje que nombra `DATABASE_URL`

#### Scenario: Valor inválido sin exponer secretos
- **GIVEN** `DATABASE_URL` con un valor que no es una URL de PostgreSQL y que contiene una contraseña
- **WHEN** la API lee su configuración
- **THEN** el mensaje nombra `DATABASE_URL`
- **AND** no contiene el valor recibido

#### Scenario: Valores por defecto en desarrollo
- **GIVEN** un entorno de desarrollo que solo define `DATABASE_URL`
- **WHEN** la API lee su configuración
- **THEN** usa el puerto 4000 y el origen web `http://localhost:3000`

#### Scenario: Secreto de seguimiento en producción
- **GIVEN** un entorno de producción sin `SECRETO_DE_SEGUIMIENTO` o con uno de menos de 32 caracteres
- **WHEN** la API lee su configuración
- **THEN** la lectura falla con un mensaje que nombra `SECRETO_DE_SEGUIMIENTO`, sin mostrar su valor
