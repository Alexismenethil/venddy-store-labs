# seguridad-base Specification

## Purpose

Proteger la API desde el primer día con cabeceras seguras, orígenes acotados al dominio de la plataforma, un límite de solicitudes por cliente y una credencial de base de datos sin privilegios de propietario.

## Requirements

### Requirement: Cabeceras de seguridad
La API SHALL enviar cabeceras de seguridad estándar en cada respuesta y MUST NOT revelar la tecnología del servidor.

#### Scenario: Respuesta con cabeceras seguras
- **WHEN** se consulta `GET /salud/en-vivo`
- **THEN** la respuesta incluye `x-content-type-options: nosniff`
- **AND** no incluye la cabecera `x-powered-by`

### Requirement: Orígenes permitidos
La API SHALL aceptar solicitudes de navegador con credenciales solo desde el origen web configurado y sus subdominios, con el mismo protocolo y puerto.

#### Scenario: Origen web permitido
- **GIVEN** el origen web `http://localhost:3000`
- **WHEN** llega una solicitud desde ese origen
- **THEN** la respuesta autoriza el origen y permite credenciales

#### Scenario: Subdominio de un negocio permitido
- **GIVEN** el origen web `http://localhost:3000`
- **WHEN** llega una solicitud desde `http://cafe-central.localhost:3000`
- **THEN** la respuesta autoriza ese origen

#### Scenario: Origen ajeno rechazado
- **WHEN** llega una solicitud desde `https://sitio-ajeno.example`
- **THEN** la respuesta no autoriza el origen

### Requirement: Límite de solicitudes por cliente
La API SHALL responder 429 con el problema `demasiadas-solicitudes` y la cabecera `retry-after` cuando un cliente supere el límite de solicitudes por minuto; las rutas de salud MUST quedar fuera del límite.

#### Scenario: Límite superado
- **GIVEN** un límite de 3 solicitudes por minuto
- **WHEN** un mismo cliente envía la cuarta solicitud a `/api-docs/openapi.json`
- **THEN** la API responde 429 con el problema `demasiadas-solicitudes` y la cabecera `retry-after`

#### Scenario: Salud fuera del límite
- **GIVEN** un límite de 3 solicitudes por minuto
- **WHEN** un mismo cliente consulta `GET /salud/en-vivo` cinco veces
- **THEN** todas las respuestas son 200

### Requirement: Credencial de operación restringida
Al iniciar, la API SHALL comprobar que su rol de PostgreSQL no es superusuario ni tiene BYPASSRLS; en producción MUST negarse a iniciar si lo es, sin mostrar la contraseña.

#### Scenario: Rol de aplicación aceptado
- **GIVEN** la API conectada con el rol de aplicación
- **WHEN** inicia
- **THEN** la comprobación aprueba

#### Scenario: Rol privilegiado en producción
- **GIVEN** el entorno de producción y una credencial de superusuario
- **WHEN** la API inicia
- **THEN** se detiene con un mensaje que nombra el rol
- **AND** el mensaje no contiene la contraseña

#### Scenario: Rol privilegiado en desarrollo
- **GIVEN** el entorno de desarrollo y una credencial de superusuario
- **WHEN** la API inicia
- **THEN** continúa y registra una advertencia que nombra el rol

### Requirement: Roles separados en el entorno local
El PostgreSQL local SHALL crear un rol propietario para cambios de esquema y un rol de aplicación que MUST NOT ser superusuario, tener BYPASSRLS, crear bases ni crear roles.

#### Scenario: Roles del entorno local
- **GIVEN** PostgreSQL iniciado con la configuración local del proyecto
- **WHEN** se consultan sus roles
- **THEN** existen el rol propietario y el rol de aplicación
- **AND** el rol de aplicación no es superusuario, no tiene BYPASSRLS y no crea bases ni roles
