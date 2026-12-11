# Proposal

## Why

Hoy no hay forma de crear un negocio: todos salen de la semilla. Cada negocio paga una mensualidad, así que la plataforma necesita darlos de alta, saber quién está al día y suspender al que no paga, sin tocar la base a mano. Este avance cubre:
- **RF-11 / HU11, primera parte:** el actor «Operador de plataforma» de `01-actores.md` crea negocios, los lista con su estado y su vigencia, y los suspende o reactiva. El subdominio es único y el acceso transversal queda reservado a la plataforma.
- **AC01 / EQ01:** el operador administra el registro de negocios sin leer sus datos internos. El rol de aplicación no puede borrar negocios ni cambiar su subdominio.
- **AC02 / EQ02:** la plataforma exige una sesión de operador y rechaza la del personal. Suspender revoca las sesiones del personal: 0 operaciones aceptadas después.
- **RC04 y RC12:** el negocio nace con su subdominio registrado y su contexto propio. No hay pasarela: el pago del mes se registra a mano.
- **ADR-005 y ADR-007:** el alta escribe el negocio, su primer administrador y su estación principal en una sola unidad de trabajo, y cada módulo escribe solo sus tablas.

## What Changes

- **Ingreso del operador:**
  - Google Identity en `venddy.store/plataforma`, verificado en el servidor con el mismo verificador de las cuentas de cliente;
  - solo entran los correos de `OPERADORES_DE_PLATAFORMA`; en local, una cuenta de prueba `@venddy.test`;
  - sesión opaca de 12 h, guardada como resumen SHA-256 y revocable, que deja de valer si el correo sale de la lista.
- **Lista de negocios:** nombre, subdominio, tipo, estado, «pagado hasta» y vigencia (al día, por vencer en 7 días o vencido), con las cifras de activos, por cobrar y suspendidos.
- **Alta en un paso:**
  - pide nombre, subdominio, tipo y el primer administrador con su nombre y su PIN;
  - crea en una transacción el negocio, el administrador y la estación Cocina, con el tema por defecto de su tipo y un mes de vigencia;
  - un subdominio ocupado responde 409 y uno reservado, 422.
- **Vigencia mensual:** el operador registra hasta qué fecha está pagado el servicio.
- **Suspender y reactivar:** con el negocio suspendido, la carta y el panel responden como si no existiera y se revocan las sesiones del personal. Al reactivarlo, el personal vuelve a entrar con su PIN.
- **Web de la plataforma:**
  - `venddy.store/plataforma` con el ingreso, la lista con búsqueda y las acciones de cada negocio;
  - una hoja de alta que sugiere el subdominio desde el nombre y un PIN seguro, y al final muestra los datos para entregar al dueño;
  - solo existe en el dominio raíz y la portada no la enlaza.

## Capabilities

### New Capabilities

- `acceso-del-operador`: proveedor de acceso, ingreso con credencial verificada y lista de correos, sesión y cierre.
- `negocios-de-la-plataforma`: lista con vigencia, alta en una transacción, subdominio único y reservado, suspensión, pago mensual y permisos del rol de aplicación.
- `plataforma-web`: panel del operador en el dominio raíz.

### Modified Capabilities

Ninguna.

## Impact

- **Backend:**
  - módulo `plataforma`: subdominios reservados, alta, vigencia y operador en el dominio; casos de uso `IngresoDeOperadores` y `AdministrarNegocios`; repositorios Prisma y rutas `/api/v1/plataforma/*`;
  - contratos nuevos de `administracion` (primer administrador y revocación de las sesiones del negocio) y de `pedidos` (estación principal);
  - cambio de esquema `plataforma_de_negocios`: columna `negocios.pagado_hasta`, tabla `sesiones_de_operador` y permisos de alta, estado y vigencia sobre `negocios`;
  - `openapi.yaml`: siete operaciones y los problemas `operador-no-autorizado`, `subdominio-ocupado`, `subdominio-reservado` y `vigencia-no-valida`;
  - configuración `OPERADORES_DE_PLATAFORMA`.
- **Frontend:** `src/app/plataforma/`, `src/componentes/plataforma/`, `src/lib/api-de-plataforma.ts` y `src/proxy.ts`.
- **Pruebas:** Jest de dominio, de integración con PostgreSQL y de la web; Newman con la carpeta «Plataforma da de alta un negocio»; Playwright desde el alta hasta el primer ingreso del administrador.
- **Operación:**
  - definir `OPERADORES_DE_PLATAFORMA` en Render;
  - cobrar mensualidades vuelve comercial el uso, y Vercel Hobby no lo permite (RC06, RC09): antes del primer cobro real, la web pasa a un plan comercial.
- **Trazabilidad:** RF-11; HU11; AC01, AC02; EQ01, EQ02; RC04, RC06, RC09, RC12; ADR-001, ADR-002, ADR-005, ADR-007.
- **Fuera de alcance:**
  - planes con montos, historial de pagos y suspensión automática: siguiente avance de RF-11;
  - visitas de soporte (actor «Soporte autorizado») y el nuevo PIN para un administrador que olvidó el suyo: siguiente avance de RF-11;
  - asistente con Google Gemini para el operador y el administrador: un cambio propio, justo después de este;
  - cambiar el nombre, el tipo o el subdominio, y borrar un negocio;
  - pasarela de pagos (RC12).
