# Design

## Context

El avance 4 dejó un camino público y completo: carta, pedido por QR y seguimiento. Lo que viene (cocina, caja, inventario y catálogo) es operación del personal, y la matriz de `01-actores.md` dice quién hace qué. AC02 la exige completa y pide 0 operaciones aceptadas tras revocar. La arquitectura ubica personal y permisos en el módulo Administración (`02-arquitectura-software/arquitectura-inicial.md`).

Lo que ya existe y se reutiliza:
- negocio resuelto por subdominio y `enNegocio` con RLS forzado;
- Problem Details, `requestId` y la bitácora que censura `authorization`, `*.pin` y `*.token`;
- la mesa con su token resumido en SHA-256 (`modulos/pedidos`);
- el límite por IP y el contrato OpenAPI primero.

## Goals / Non-Goals

**Goals:**
- Ingreso con PIN, resistente a fuerza bruta y sin enumerar credenciales.
- Sesiones que se revocan al instante, y un rol que vale en cada solicitud.
- La matriz completa en el dominio, con una regla reutilizable por los avances 6 a 9.
- Mesas administrables, con un token regenerable que deja inservible el QR anterior.
- Web del personal con la misma calidad visual que la carta.

**Non-Goals:**
- Autorizar eventos de Socket.IO (avance 6, con la misma consulta de sesión).
- Operador de plataforma y visitas de soporte (RF-11, iteración 2).
- Enlazar dispositivos, recuperar el PIN por correo y sesión en cookie HttpOnly (Sprint 3).

## Decisions

### 1. Módulo `administracion` y su contrato

| Capa | Piezas |
|---|---|
| `dominio` | `Rol`, `Operacion`, matriz `puede(rol, operacion)`, `Personal`, reglas del PIN y `Sesion` con vencimiento |
| `aplicacion` | `ListarAcceso`, `IniciarSesion`, `ConsultarSesion`, `CerrarSesion`, `ListarPersonal`, `CrearPersonal`, `CambiarPersonal`, `RestablecerPin` y `RevocarSesiones`; puertos `RepositorioDePersonal`, `RepositorioDeSesiones`, `ResumidorDePin` y `GeneradorDeTokens` |
| `infraestructura` | repositorios Prisma, `ResumidorDePinScrypt` y `GeneradorDeTokensAleatorios` |
| `presentacion` | rutas, `autenticarPersonal`, `exigirPermiso(operacion)`, límite de ingresos y mapa de errores |

El `index.ts` exporta `crearModuloAdministracion`, `exigirPermiso` y los tipos `Rol` y `Operacion`. `pedidos` protege sus rutas de mesas con `exigirPermiso('configurar-catalogo-y-personal')`, sin conocer cómo se guardan las sesiones.

`ResumidorSha256` pasa a `compartido/infraestructura`, porque lo usan pedidos (mesas) y administración (sesiones). El puerto `Resumidor` pasa a `compartido/aplicacion`.

Alternativa descartada: un módulo `acceso` aparte. La arquitectura ya define Administración como dueño de personal y permisos, y un noveno módulo contradiría los ocho documentados.

### 2. PIN de seis dígitos con scrypt

- El PIN es exactamente de seis dígitos. Se rechazan seis cifras iguales y las secuencias ascendentes o descendentes con 422 `pin-demasiado-simple`.
- El resumen usa `scrypt` de `node:crypto` con N = 2¹⁴, r = 8, p = 1, sal aleatoria de 16 bytes y 32 bytes de salida. Se guarda como `scrypt$16384$8$1$<sal>$<resumen>` en base64url, para poder subir el costo sin migrar.
- La comparación usa `timingSafeEqual`. Si la persona no existe o está desactivada, igual se calcula un resumen ficticio, para que el tiempo no delate cuál falló.
- `scrypt` corre asíncrono en el pool de libuv, sin bloquear el bucle de eventos.

Alternativas descartadas:
- PIN de cuatro dígitos: con 5 intentos cada 15 minutos son 480 intentos al día, cerca del 5 % de una cuenta.
- bcrypt o Argon2: dependencias nativas para algo que el runtime ya resuelve con un algoritmo de memoria dura.
- PIN único por negocio sin elegir persona: obligaría a comparar contra todos los resúmenes con sal.

### 3. Bloqueo por cuenta con un contador atómico

`personal` guarda `intentos_fallidos` y `bloqueado_hasta`. Un fallo ejecuta una sola sentencia:

```sql
UPDATE personal
SET intentos_fallidos = intentos_fallidos + 1,
    bloqueado_hasta = CASE WHEN intentos_fallidos + 1 >= 5 THEN now() + interval '15 minutes' END
WHERE id = $1
```

PostgreSQL bloquea la fila durante el `UPDATE`, así que diez fallos simultáneos suman diez sin perder ninguno. Un ingreso correcto pone el contador en 0. Antes de comparar el PIN se revisa `bloqueado_hasta`, y si sigue vigente la API responde 429 con `acceso-bloqueado` y `retry-after` en segundos.

Además, la ruta de ingreso tiene su propio límite por IP: 20 por minuto. Así una ráfaga no satura el pool de scrypt.

Alternativa descartada: contar los intentos en memoria. Se pierden al reiniciar la API y no reflejan los intentos en paralelo de forma confiable.

### 4. Sesión opaca, revocable y consultada en cada solicitud

- **Token:** 32 bytes aleatorios en base64url (43 caracteres), que viajan como `Authorization: Bearer`, igual que el token de mesa y la clave de seguimiento.
- **Guardado:** `sesiones_de_personal` guarda `token_resumen char(64)` único, `creada_en`, `vence_en` a 12 horas (un turno) y `revocada_en`.
- **Comprobación:** cada ruta protegida hace una consulta indexada dentro de `enNegocio`:

  ```sql
  SELECT p.id, p.nombre, p.rol
  FROM sesiones_de_personal s JOIN personal p ON p.id = s.personal_id
  WHERE s.token_resumen = $1 AND s.revocada_en IS NULL AND s.vence_en > now() AND p.activo
  ```

  Por RLS, una sesión de otro negocio no aparece y responde 401. El rol sale de esa consulta y no del token, así que un cambio de rol vale en la solicitud siguiente.
- **Revocación:** el cierre propio, el cierre que hace el administrador, el PIN restablecido y la desactivación ponen `revocada_en = now()`. La revocación confirma antes de responder, y toda solicitud posterior relee la fila: por eso se cumple «0 operaciones aceptadas tras revocar» (EQ02).
- **En la web:** el token vive en `sessionStorage` de la pestaña. Sobrevive a una recarga y se pierde al cerrar la pestaña, algo deseable en una tablet compartida. Un 401 lo borra.

Alternativas descartadas:
- JWT: revocar al instante exige una lista negra consultada en cada solicitud, o sea la misma consulta con más piezas.
- Cookie HttpOnly hoy: la web (`dulce-portal.localhost`) y la API (`localhost`) son sitios distintos en desarrollo, lo que exige `SameSite=None` y CORS con credenciales. Se retoma en el Sprint 3, cuando web y API compartan sitio.

### 5. Autorización por matriz en el dominio

```ts
const MATRIZ: Record<Rol, readonly Operacion[]> = {
  preparacion: ['cambiar-preparacion'],
  caja: ['cobrar-y-anular', 'turno-y-arqueo'],
  administrador: [
    'cambiar-preparacion', 'cobrar-y-anular', 'turno-y-arqueo',
    'ajustar-stock', 'configurar-catalogo-y-personal', 'consultar-reportes',
  ],
};
```

`exigirPermiso(operacion)` es una regla de Express que corre después de `autenticarPersonal`. Responde 403 con `permiso-denegado` sin tocar el caso de uso. Las operaciones que todavía no tienen rutas (cocina, caja, stock y reportes) ya figuran en la matriz y su prueba.

Alternativa descartada: guardar los permisos por persona en la base. La matriz es una regla del negocio, igual para todos, y en código se prueba completa en milisegundos.

### 6. Un administrador activo como mínimo, con bloqueo de filas

`CambiarPersonal` y la desactivación corren en la unidad de trabajo con READ COMMITTED. Antes de aplicar un cambio que quite un administrador, la transacción ejecuta:

```sql
SELECT id FROM personal
WHERE negocio_id = $1 AND rol = 'administrador' AND activo
FOR UPDATE
```

Dos cambios cruzados se ordenan: el segundo espera, vuelve a contar y responde 409 con `ultimo-administrador`. El conteo previo sin bloqueo se descartó porque los dos cambios lo pasarían a la vez.

### 7. Mesas administrables en `pedidos`

- La mesa ya vive en `pedidos`. Sus casos de uso nuevos son `ListarMesas`, `CrearMesa`, `CambiarMesa` y `RegenerarTokenDeMesa`.
- El token se genera con el mismo `GeneradorDeTokens` (32 bytes) y se devuelve una sola vez, en el alta o la regeneración. La base guarda solo su resumen.
- Reimprimir un QR perdido significa regenerarlo. Guardar el token cifrado para mostrarlo otra vez agregaría una clave más que custodiar.
- La regeneración es un `UPDATE` del resumen dentro de `enNegocio`. Al confirmar, el token anterior ya no encuentra fila, y `VerificarMesa` y `RegistrarPedido` responden 401.
- `RepositorioDeMesas.buscar` ya filtra `activa`, así que una mesa desactivada responde 401 sin cambiar el avance 4.
- El cambio de esquema agrega el índice único `(negocio_id, lower(nombre))` en `mesas` para el 409 `nombre-en-uso`.
- El orden natural («Mesa 2» antes de «Mesa 10») usa `Intl.Collator('es', { numeric: true })` en la aplicación, porque son pocas filas.

### 8. Lista pública de nombres para el ingreso

`GET /acceso` muestra solo el identificador y el nombre del personal activo. Elegir la persona y marcar el PIN es el gesto del mostrador. El riesgo de mostrar nombres se acota con el bloqueo por cuenta y el PIN de seis dígitos: 480 intentos al día cubren el 0,05 % de una cuenta.

Alternativa descartada por ahora: enlazar el dispositivo con un código del administrador. Es mejor en un local grande, pero agrega un flujo completo; queda para el Sprint 3.

### 9. Contrato OpenAPI

| Ruta | Quién | Respuestas |
|---|---|---|
| `GET /api/v1/negocios/{subdominio}/acceso` | Público | 200, 404 |
| `POST …/sesiones` | Público con PIN | 201, 400, 401, 404, 429 |
| `GET …/sesion` | Sesión | 200, 401 |
| `DELETE …/sesion` | Sesión | 204, 401 |
| `GET …/personal` | Configurar personal | 200, 401, 403 |
| `POST …/personal` | Configurar personal | 201, 400, 401, 403, 409, 422 |
| `PATCH …/personal/{id}` | Configurar personal | 200, 400, 401, 403, 404, 409 |
| `PUT …/personal/{id}/pin` | Configurar personal | 204, 400, 401, 403, 404, 422 |
| `DELETE …/personal/{id}/sesiones` | Configurar personal | 204, 401, 403, 404 |
| `GET …/mesas` | Configurar personal | 200, 401, 403 |
| `POST …/mesas` | Configurar personal | 201, 400, 401, 403, 409 |
| `PATCH …/mesas/{id}` | Configurar personal | 200, 400, 401, 403, 404, 409 |
| `POST …/mesas/{id}/token` | Configurar personal | 200, 401, 403, 404 |

- Esquema de seguridad: `sesionDePersonal` (http bearer).
- Esquemas: `PersonaParaIngreso`, `SolicitudDeSesion`, `SesionDePersonal`, `PersonaDelNegocio`, `SolicitudDePersona`, `CambioDePersona`, `SolicitudDePin`, `MesaDelNegocio`, `MesaConToken` y `CambioDeMesa`.
- Problemas: `credenciales-no-validas` (401), `acceso-bloqueado` (429), `sesion-no-valida` (401), `permiso-denegado` (403), `nombre-en-uso` (409), `ultimo-administrador` (409), `pin-demasiado-simple` (422), `persona-no-encontrada` y `mesa-no-encontrada` (404).

### 10. Web del personal

- **Ruta:** el `proxy` reescribe `/personal` del subdominio a `/personal/[subdominio]`. La página es un componente de cliente con `noindex`, sin caché de servidor.
- **Piezas en `src/componentes/personal/`:**

  | Pieza | Qué hace |
  |---|---|
  | `sesion-del-personal.tsx` | contexto con el token en `sessionStorage` (`venddy:sesion:<subdominio>`); un 401 la borra |
  | `ingreso-con-pin.tsx` | personas en pastillas con su inicial, seis puntos y teclado de 3 × 4 con teclas de 64 px; entra al sexto dígito; avisos de PIN incorrecto y de bloqueo con los minutos |
  | `panel-del-personal.tsx` | cabecera con el negocio, la persona, su rol y «Cerrar sesión»; secciones según `puede` |
  | `mesas-del-negocio.tsx` | tarjetas de mesa, alta, activación, «Nuevo QR» con confirmación y la hoja del QR |
  | `codigo-qr.tsx` | SVG con `uqr` del enlace `<origen>/#mesa=<token>`, el nombre de la mesa, «Abrir la carta de esta mesa» e «Imprimir» |
  | `personal-del-negocio.tsx` | lista, alta con el PIN dos veces, rol, activación, PIN nuevo y cerrar sesiones |

- **Guía visual de la carta:** el ingreso usa el rótulo «Acceso seguro», el título en display y el filete. Las hojas, botones, pastillas y sombras reutilizan los tokens del tema del negocio. La impresión oculta todo menos la tarjeta del QR con `@media print`.
- **Accesibilidad:** el teclado es un grupo de botones con nombre y también acepta las teclas numéricas; los puntos anuncian «N de 6»; los avisos usan `role="status"`.

Alternativas descartadas para el QR:
- `qrcode`: pesa más y trae codificadores que no se usan.
- Generar un PNG en la API: obligaría a la API a conocer el dominio público de la web.

### 11. Pruebas y evidencia de EQ02

- **Jest de dominio:** la matriz recorre las 18 combinaciones contra una tabla copiada de `01-actores.md`, y se prueban las reglas del PIN y el vencimiento.
- **Integración con PostgreSQL:**
  - ingreso, bloqueo y diez fallos simultáneos;
  - sesión vencida, de otro negocio y sin token;
  - revocación con cien solicitudes simultáneas, rol cambiado y último administrador concurrente;
  - mesas regeneradas y desactivadas sobre `/mesa` y `/pedidos`.
- **Jest de la web:** ingreso, sesión perdida, panel por rol, QR con confirmación y alta con PIN confirmado.
- **Playwright:** «Ingreso desde la web» y «Mesa nueva lista para pedir», que cierra el ciclo administrador → QR → carta.
- **Evidencia:** EQ02 se registra en `08-escenarios-atributos-calidad.md` con las 18 combinaciones, las rutas probadas por rol y el resultado de la revocación, con fecha y commit.

## Risks / Trade-offs

- **[XSS con el token en `sessionStorage`]** → La web no carga scripts de terceros, React escapa el contenido, el token vence en 12 horas y se revoca en el acto. La cookie HttpOnly queda para el Sprint 3.
- **[Nombres visibles en el ingreso]** → Solo nombres del personal activo, con bloqueo por cuenta y límite por IP. Enlazar dispositivos queda para el Sprint 3.
- **[Una consulta más por solicitud protegida]** → Es una búsqueda por índice único dentro de la transacción del negocio. Las rutas públicas de la carta no la pagan.
- **[QR perdido obliga a regenerar]** → Es explícito en la web: el aviso dice que el QR anterior dejará de servir.
- **[Ráfagas de ingreso y el pool de scrypt]** → Límite de 20 ingresos por minuto por IP y bloqueo por cuenta.

## Migration Plan

1. Cambio de esquema `acceso_del_personal`:
   - enum `rol_de_personal` y tablas `personal` y `sesiones_de_personal`;
   - `CHECK` para el formato del resumen y `intentos_fallidos >= 0`;
   - índices únicos `(negocio_id, lower(nombre))` en `personal` y en `mesas`, y `token_resumen` único;
   - `aislar_por_negocio` en las dos tablas;
   - `venddy_app` con SELECT, INSERT y UPDATE en ambas, sin DELETE.
2. La semilla agrega personal de demostración en los dos negocios: administración, caja, preparación y una persona desactivada. Los PIN de prueba quedan en `frontend/e2e/ayuda/personal.ts`.
3. Sin variables de entorno nuevas: los plazos (12 horas, 5 intentos, 15 minutos, 20 por minuto) son reglas del dominio y de la presentación.
4. Reversión: la API anterior no consulta estas tablas, así que volver al commit previo basta; las tablas pueden quedar.
