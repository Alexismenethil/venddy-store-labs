# negocios-de-la-plataforma Specification

## Purpose

Dar al operador el registro de los negocios de Venddy: crearlos en un paso, saber cuáles están al día con su mensualidad y suspender o reactivar su servicio, sin entrar a sus datos.

## Requirements

### Requirement: Lista de negocios
`GET /api/v1/plataforma/negocios` SHALL responder 200 con cada negocio: id, nombre, subdominio, tipo, estado, `pagadoHasta`, vigencia y fecha de alta. Primero van los activos y, dentro de cada estado, el pago que vence antes. Un resumen MUST contar los activos, los activos por cobrar (vencidos o por vencer) y los suspendidos. La respuesta MUST NOT incluir datos internos del negocio.

#### Scenario: Lista de negocios de la plataforma
- **GIVEN** `dulce-portal` activo y pagado hasta dentro de 20 días, `cafe-alameda` activo con el pago vencido hace 6 días y `cerrado-temporal` suspendido
- **WHEN** Lucía consulta `GET /api/v1/plataforma/negocios`
- **THEN** `cafe-alameda` aparece antes que `dulce-portal`, `cerrado-temporal` aparece después de los activos y el resumen los cuenta como dos activos, uno por cobrar y uno suspendido

### Requirement: Vigencia del pago
La vigencia SHALL calcularse con la fecha de hoy en Lima: `vencido` si `pagadoHasta` es anterior a hoy, `por-vencer` si faltan 7 días o menos y `al-dia` en otro caso.

#### Scenario: Vigencia según la fecha de pago
- **GIVEN** las 23:30 del 11/12/2026 en Lima, que en UTC ya son del 12/12
- **WHEN** se calcula la vigencia de pagos hasta el 10/12, el 11/12, el 18/12 y el 19/12
- **THEN** resultan `vencido`, `por-vencer`, `por-vencer` y `al-dia`

### Requirement: Alta de negocio
`POST /api/v1/plataforma/negocios` con nombre, subdominio, tipo y `administrador: { nombre, pin }` SHALL crear en una sola transacción el negocio activo con un mes de vigencia, su primer administrador con ese PIN y la estación principal «Cocina». MUST responder 201 con el negocio y el administrador, sin el PIN. Si una parte falla, MUST NOT quedar nada creado.

#### Scenario: Alta de un negocio
- **GIVEN** Lucía con una sesión de operador
- **WHEN** da de alta «La Esquina» con el subdominio `la-esquina`, el tipo `restaurante` y a Rosa como administradora con el PIN `482913`
- **THEN** la API responde 201 con el negocio activo, pagado hasta un mes después de hoy, y con Rosa sin su PIN
- **AND** Rosa ingresa a `la-esquina` con ese PIN, Cocina es la única estación y la carta responde 200 sin secciones y con la forma de foto `redondeada`

#### Scenario: Alta interrumpida sin restos
- **GIVEN** una falla al crear la estación principal
- **WHEN** Lucía da de alta `sin-cocina`
- **THEN** la API responde 500 con `error-interno`, no quedan ni el negocio ni su administrador, y un alta posterior con `sin-cocina` responde 201

### Requirement: Subdominio único
Cada subdominio SHALL pertenecer a un solo negocio. Un alta con un subdominio ya registrado, activo o suspendido, MUST responder 409 con `subdominio-ocupado` sin crear nada, también cuando dos altas llegan al mismo tiempo.

#### Scenario: Subdominio ocupado
- **GIVEN** `cerrado-temporal` suspendido
- **WHEN** Lucía da de alta otro negocio con el subdominio `cerrado-temporal`
- **THEN** la API responde 409 con `subdominio-ocupado` y el negocio suspendido conserva su nombre y su estado

#### Scenario: Altas simultáneas con el mismo subdominio
- **GIVEN** el subdominio `doble-alta` libre
- **WHEN** llegan a la vez dos altas con `doble-alta`
- **THEN** una responde 201, la otra 409 con `subdominio-ocupado`, y existen un solo negocio y un solo administrador con ese subdominio

### Requirement: Subdominio reservado
Los subdominios `www`, `api`, `app`, `admin`, `plataforma`, `soporte`, `ayuda`, `correo`, `mail`, `estado`, `docs` y `cdn` SHALL quedar reservados para Venddy. Un alta con uno de ellos MUST responder 422 con `subdominio-reservado` sin crear nada.

#### Scenario: Alta con subdominio reservado
- **GIVEN** Lucía con una sesión de operador
- **WHEN** da de alta un negocio con el subdominio `plataforma` y otro con `www`
- **THEN** las dos respuestas son 422 con `subdominio-reservado`

### Requirement: PIN del primer administrador
El PIN del primer administrador SHALL cumplir las reglas del PIN del personal: seis dígitos que no sean todos iguales ni consecutivos. Un PIN simple MUST responder 422 con `pin-demasiado-simple` antes de crear el negocio.

#### Scenario: Alta con PIN simple
- **GIVEN** Lucía con una sesión de operador
- **WHEN** da de alta `pin-simple` con el PIN `123456`
- **THEN** la API responde 422 con `pin-demasiado-simple` y el subdominio `pin-simple` sigue libre

### Requirement: Suspensión del negocio
`PATCH /api/v1/plataforma/negocios/{id}` con `estado: "suspendido"` SHALL suspender el negocio y revocar en la misma transacción todas las sesiones de su personal. Desde entonces, su carta, su acceso y sus operaciones MUST responder como los de un subdominio inexistente. Un id desconocido MUST responder 404 con `negocio-no-encontrado`.

#### Scenario: Suspensión de un negocio
- **GIVEN** `la-esquina` activo y Rosa con una sesión vigente
- **WHEN** Lucía lo suspende
- **THEN** la API responde 200 con `estado: "suspendido"`, la carta de `la-esquina` responde 404 con `negocio-no-encontrado` y la siguiente consulta de Rosa responde 401 con `sesion-no-valida`

#### Scenario: Negocio desconocido en la plataforma
- **GIVEN** Lucía con una sesión de operador
- **WHEN** suspende un id que no pertenece a ningún negocio
- **THEN** la API responde 404 con `negocio-no-encontrado`

### Requirement: Reactivación del negocio
El mismo `PATCH` con `estado: "activo"` SHALL reactivar un negocio suspendido. Su personal MUST volver a ingresar con su PIN, porque las sesiones revocadas no reviven. Pedir el estado que el negocio ya tiene MUST responder 200 sin otros cambios.

#### Scenario: Reactivación de un negocio
- **GIVEN** `la-esquina` suspendido y la sesión de Rosa revocada
- **WHEN** Lucía lo reactiva dos veces seguidas
- **THEN** las dos respuestas son 200 con `estado: "activo"`, la carta responde 200, el token anterior de Rosa sigue rechazado y Rosa ingresa de nuevo con su PIN

### Requirement: Pago mensual registrado
El mismo `PATCH` con `pagadoHasta` SHALL guardar esa fecha y responder el negocio con su vigencia. La fecha MUST estar entre el día del alta y un año después de hoy; fuera de ese rango, responde 422 con `vigencia-no-valida` sin cambios. Repetir la misma fecha MUST dar el mismo resultado.

#### Scenario: Mes pagado registrado
- **GIVEN** `cafe-alameda` con el pago vencido hace 6 días
- **WHEN** Lucía guarda dos veces como `pagadoHasta` la fecha de un mes después de hoy
- **THEN** las dos respuestas son 200 con esa fecha y la vigencia `al-dia`

#### Scenario: Fecha de pago fuera de rango
- **GIVEN** `la-esquina` dado de alta hoy
- **WHEN** Lucía guarda como `pagadoHasta` la fecha de ayer y después una fecha a 400 días
- **THEN** las dos respuestas son 422 con `vigencia-no-valida` y `la-esquina` conserva su fecha anterior

### Requirement: Registro de negocios protegido
El rol de aplicación de PostgreSQL SHALL poder crear negocios y cambiar solo su estado y su vigencia. MUST NOT borrarlos ni cambiar su subdominio, su nombre o su tipo.

#### Scenario: Registro de negocios sin borrado
- **GIVEN** el rol de aplicación conectado a PostgreSQL
- **WHEN** intenta borrar un negocio y cambiar su subdominio
- **THEN** PostgreSQL rechaza las dos operaciones por falta de permiso y el negocio queda igual

### Requirement: Alta propia con Google
Una persona con cuenta de Google SHALL crear su negocio en `POST /api/v1/altas` con los datos del alta del operador y, si quiere, la carta propuesta. El negocio nace activo con un mes de vigencia. Incluye su primer administrador, la estación principal, la carta inicial y el correo del dueño. Cada cuenta MUST crear un solo negocio; un segundo intento responde 409 `alta-ya-registrada`.

#### Scenario: Alta propia con carta inicial
- **GIVEN** una cuenta de Google sin negocio
- **WHEN** pide una propuesta y crea el negocio con esa carta
- **THEN** la carta pública muestra sus secciones y su paleta, el estado de la cuenta muestra el negocio y el operador lo ve con el correo del dueño

#### Scenario: Una cuenta, un negocio
- **GIVEN** una cuenta que ya creó su negocio
- **WHEN** intenta crear otro
- **THEN** la API responde 409 `alta-ya-registrada`

### Requirement: Propuesta para el operador
El operador SHALL consultar su cupo y pedir propuestas en `/api/v1/plataforma/asistente` y `/api/v1/plataforma/propuestas`. Si el subdominio propuesto está ocupado o reservado, la API MUST proponer uno libre con un sufijo de `-2` a `-9`.

#### Scenario: Propuesta para el operador
- **WHEN** el operador pide una propuesta
- **THEN** recibe un subdominio libre y su cupo sube en uno

### Requirement: Aviso de altas propias
Con `RESEND_API_KEY`, la API SHALL avisar por correo a los operadores de la plataforma cada alta propia, con el nombre, la dirección de la carta y el correo del dueño. Si el correo falla, el alta MUST quedar creada y la falla solo se registra.

#### Scenario: Aviso por correo de un alta propia
- **WHEN** una cuenta crea su negocio y hay clave de Resend
- **THEN** los operadores reciben «Nuevo negocio en Venddy» con la dirección de la carta
