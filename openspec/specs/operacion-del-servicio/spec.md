# operacion-del-servicio Specification

## Purpose

Mantener la API predecible y fácil de diagnosticar: inicia solo con una configuración válida, informa su salud, responde los errores con un formato único, identifica cada solicitud y se detiene sin cortar el trabajo en curso.

## Requirements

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

### Requirement: Servicio en vivo
La API SHALL responder `GET /salud/en-vivo` con 200, su estado y su versión, sin consultar dependencias externas.

#### Scenario: Proceso activo
- **WHEN** se consulta `GET /salud/en-vivo`
- **THEN** la API responde 200 con `estado` igual a `en-vivo` y la versión publicada

#### Scenario: En vivo sin depender de la base
- **GIVEN** la API ya está en ejecución y PostgreSQL se vuelve inaccesible
- **WHEN** se consulta `GET /salud/en-vivo`
- **THEN** la API responde 200

### Requirement: Servicio listo
La API SHALL responder `GET /salud/listo` con 200 solo cuando PostgreSQL responde, y MUST responder 503 con el problema `servicio-no-disponible` cuando no responde.

#### Scenario: Base de datos disponible
- **GIVEN** PostgreSQL disponible
- **WHEN** se consulta `GET /salud/listo`
- **THEN** la API responde 200 con `estado` igual a `listo` y la base de datos `disponible`

#### Scenario: Base de datos no disponible
- **GIVEN** la API ya está en ejecución y PostgreSQL se vuelve inaccesible
- **WHEN** se consulta `GET /salud/listo`
- **THEN** la API responde 503 con el problema `servicio-no-disponible`
- **AND** la respuesta no revela la cadena de conexión

### Requirement: Errores uniformes
La API SHALL responder todo error con el tipo de contenido `application/problem+json` (RFC 9457), con los campos `type`, `title`, `status`, `codigo` e `idSolicitud`.

#### Scenario: Ruta inexistente
- **WHEN** se solicita una ruta que no figura en el contrato
- **THEN** la API responde 404 con el problema `recurso-no-encontrado`

#### Scenario: JSON mal formado
- **WHEN** una solicitud envía un cuerpo JSON que no se puede leer
- **THEN** la API responde 400 con el problema `json-invalido`

#### Scenario: Regla de negocio incumplida
- **GIVEN** un caso de uso que rechaza la operación con un error de dominio de tipo regla incumplida
- **WHEN** termina la solicitud
- **THEN** la API responde 422 con el código definido por el dominio

#### Scenario: Error inesperado
- **GIVEN** una falla no controlada durante la solicitud
- **WHEN** termina la solicitud
- **THEN** la API responde 500 con el problema `error-interno`
- **AND** el mensaje interno de la falla no aparece en la respuesta

### Requirement: Identificador de solicitud
La API SHALL asignar a cada solicitud un identificador, devolverlo en la cabecera `x-request-id` e incluirlo en cada registro de la bitácora asociado a esa solicitud.

#### Scenario: Identificador generado
- **GIVEN** una solicitud sin la cabecera `x-request-id`
- **WHEN** la API responde
- **THEN** la respuesta incluye un `x-request-id` nuevo

#### Scenario: Identificador propagado
- **GIVEN** una solicitud con un `x-request-id` válido
- **WHEN** la API responde
- **THEN** la respuesta conserva el mismo identificador

#### Scenario: Identificador inseguro reemplazado
- **GIVEN** una solicitud cuyo `x-request-id` tiene caracteres no permitidos o más de 128 caracteres
- **WHEN** la API responde
- **THEN** la respuesta incluye un identificador nuevo

### Requirement: Bitácora sin secretos
La bitácora MUST censurar las cabeceras `authorization`, `cookie` y `set-cookie`, y los campos de contraseña, PIN, token o clave.

#### Scenario: Cabeceras sensibles censuradas
- **GIVEN** una solicitud con las cabeceras `authorization` y `cookie`
- **WHEN** la API la registra en la bitácora
- **THEN** el registro muestra ambas cabeceras censuradas y no contiene sus valores

### Requirement: Cierre ordenado
Al recibir SIGTERM o SIGINT, la API SHALL dejar de aceptar conexiones, esperar las solicitudes en curso dentro de un plazo y cerrar sus conexiones a PostgreSQL antes de salir.

#### Scenario: Señal de terminación
- **GIVEN** la API atendiendo solicitudes
- **WHEN** recibe SIGTERM
- **THEN** cierra el servidor HTTP y las conexiones a PostgreSQL
- **AND** termina con código 0

#### Scenario: Plazo de cierre vencido
- **GIVEN** una solicitud que no termina dentro del plazo de cierre
- **WHEN** vence el plazo
- **THEN** la API termina con código 1 y registra el motivo

### Requirement: API despierta en horario de atención
Un flujo programado de GitHub Actions SHALL consultar `GET /salud/en-vivo` de la API publicada cada 10 minutos de 7:00 a 23:00, hora de Lima, para que el plan gratuito de Render no la duerma en ese horario. El flujo MUST NOT consultar rutas que lean la base.

#### Scenario: Llamada programada a la API
- **WHEN** se revisa el flujo programado de la API
- **THEN** consulta `GET /salud/en-vivo` de producción cada 10 minutos entre las 12:00 y las 3:59 UTC, que en Lima son de 7:00 a 22:59, y no consulta otra ruta
