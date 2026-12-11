# Spec Delta

## ADDED Requirements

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
