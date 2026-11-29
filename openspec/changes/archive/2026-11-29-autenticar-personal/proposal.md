# Proposal

## Why

Hasta el avance 4 todo lo que existe es público: la carta, el pedido por QR y su seguimiento. Cocina, caja, inventario y catálogo (avances 6 a 8) necesitan saber quién opera y qué puede hacer. Este avance agrega:
- **AC02 / EQ02:** acceso del personal con el 100 % de la [matriz de permisos](../../../docs/01-analisis-de-sistema/01-actores.md#permisos-por-actor) correcta y 0 operaciones aceptadas tras revocar una sesión.
- **ADR-005 y RC04:** autorización en el backend dentro del negocio del subdominio, con RLS.
- **RF-03:** un token de mesa regenerado deja de servir para pedir. El avance 4 dejó la administración de mesas para este avance.
- **RF-02, RF-07, RF-09 y RF-14:** piden «con permisos». Este avance deja lista la matriz que esos avances usarán.

## What Changes

- **Personal del negocio:** cada persona tiene nombre, rol y un PIN de seis dígitos. Los roles son administrador, caja y preparación.
  - El PIN se guarda con scrypt, y se rechazan los PIN triviales.
  - Cinco intentos fallidos seguidos bloquean la cuenta 15 minutos.
- **Sesiones revocables:** el ingreso entrega un token opaco de 12 horas, y la base guarda solo su resumen SHA-256.
  - Cada operación protegida relee la sesión y el rol, así que revocar, desactivar o cambiar el rol vale desde la siguiente solicitud.
  - Cerrar sesión, restablecer el PIN y desactivar a una persona revocan sus sesiones.
- **Matriz de permisos:** las seis operaciones del personal de `01-actores.md` quedan en el dominio. Una regla en la presentación exige la operación de cada ruta, y responde 403 con `permiso-denegado` cuando el rol no la tiene.
- **Administración del personal:** alta, cambio de rol, desactivación, restablecer el PIN y cerrar sus sesiones. Siempre queda al menos un administrador activo.
- **Administración de mesas:** alta, cambio de nombre, desactivación y regeneración del código QR. El token se muestra una sola vez; el anterior deja de servir en el acto.
- **Web del personal** en `https://<subdominio>.venddy.store/personal`, según la guía visual:
  - ingreso con la persona y un teclado de PIN;
  - panel por rol;
  - mesas con su código QR listo para imprimir;
  - personal del negocio.

## Capabilities

### New Capabilities

- `acceso-del-personal`: ingreso con PIN, bloqueo por intentos, sesión revocable y su comprobación en cada operación.
- `permisos-del-personal`: matriz de permisos por rol aplicada en la API.
- `administracion-del-personal`: alta, cambios, PIN y sesiones del personal, con un administrador activo garantizado.
- `administracion-de-mesas`: mesas del negocio con alta, desactivación y código QR regenerable.
- `personal-web`: ingreso y panel del personal en la web del negocio.

### Modified Capabilities

Ninguna. Las reglas de mesas desactivadas o regeneradas se describen en `administracion-de-mesas`.

## Impact

- **Backend:**
  - módulo nuevo `modulos/administracion` con personal, sesiones y permisos. Su `index.ts` exporta la regla `exigirPermiso`;
  - `modulos/pedidos` suma las rutas de mesas protegidas con esa regla;
  - el `ResumidorSha256` pasa de `pedidos` a `compartido` porque ahora lo usan dos módulos;
  - esquema: cambio `acceso_del_personal` con 2 tablas nuevas con RLS forzado y un índice único de nombres de mesa; la semilla agrega personal de demostración;
  - `openapi.yaml`: 13 rutas, el esquema de seguridad `sesionDePersonal` y 8 problemas nuevos.
- **Frontend:** ruta `/personal` en el subdominio del negocio, `src/componentes/personal/` y el paquete `uqr` para dibujar el QR en SVG.
- **Pruebas:**
  - Jest con la matriz completa;
  - integración con PostgreSQL para bloqueos, concurrencia y revocación;
  - Playwright para el ingreso y una mesa nueva lista para pedir.
- **Documentación:**
  - módulo Administración y rutas en `docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md`;
  - resultado de EQ02 en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- **Trazabilidad:** RF-02, RF-03, RF-07, RF-09, RF-14; HU02, HU03; AC01, AC02, AC09; EQ02; RC04, RC11; ADR-002 y ADR-005.
- **Fuera de alcance:**
  - comandas y estados en tiempo real, con la autorización de eventos de Socket.IO (avance 6);
  - turno, cobros y anulación (avance 7);
  - catálogo, stock y reportes del administrador (avances 8 y 9);
  - operador de plataforma y visitas de soporte (RF-11, iteración 2);
  - enlazar dispositivos, recuperar el PIN por correo y sesión en cookie HttpOnly con la web y la API en el mismo sitio (Sprint 3).
