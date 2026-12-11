# Design

## Context

`plataforma` solo resuelve un negocio por su subdominio, y el rol `venddy_app` solo puede leer `negocios`. Los negocios nacen en la semilla con su personal y dos estaciones. Un negocio suspendido ya responde como inexistente: `BuscarNegocioPorSubdominioCasoUso` lo descarta en cada solicitud, y la carta, el acceso del personal y los pedidos dependen de esa búsqueda. Google Identity ya funciona en el dominio raíz, que es su único origen autorizado, y la API verifica sus credenciales en `fidelidad`.

## Goals / Non-Goals

**Goals:** el operador entra con Google, da de alta un negocio listo para usar, sabe quién está al día y suspende o reactiva el servicio.

**Non-Goals:** leer o cambiar datos internos de un negocio desde la plataforma; administrar operadores desde la web.

## Decisions

### 1. Datos

Cambio de esquema `plataforma_de_negocios`:

| Tabla | Cambio |
|---|---|
| `negocios` | `pagado_hasta DATE NOT NULL DEFAULT (((now() AT TIME ZONE 'America/Lima') + interval '1 month')::date)`. Los negocios existentes quedan pagados hasta un mes después del cambio. |
| `sesiones_de_operador` | `id`, `correo VARCHAR(254)`, `nombre VARCHAR(80)`, `token_resumen CHAR(64)` único con `CHECK` hexadecimal, `creada_en`, `vence_en` y `revocada_en`. |

Permisos de `venddy_app`:
- `INSERT` sobre `negocios` y `UPDATE` solo de `estado`, `pagado_hasta` y `actualizado_en`. Sin `DELETE`.
- `SELECT` e `INSERT` sobre `sesiones_de_operador`, y `UPDATE` solo de `revocada_en`.

`sesiones_de_operador` no tiene `negocio_id`: es de la plataforma y no pasa por `aislar_por_negocio`. El índice único del token sirve a la consulta de cada solicitud. `negocios` no suma índices: la lista lee la tabla completa, que tendrá decenas de filas.

**Descartado:** una tabla de pagos con historial. Es parte de los planes y, con `negocio_id`, exigiría RLS, que impide la lectura transversal de la lista.

### 2. Operadores por configuración

`OPERADORES_DE_PLATAFORMA` lista correos separados por comas. `leerConfiguracion`, en `backend/src/compartido/infraestructura/configuracion.ts`, los valida con zod, los pasa a minúsculas, quita los repetidos y los entrega como `operadoresDePlataforma: string[]`. Sin la variable, la lista queda vacía y nadie entra. En `DependenciasDeApp.configuracion` el campo es opcional y vale `[]` si falta; `crearAppDePrueba`, en `backend/tests/ayuda/app-de-prueba.ts`, suma `operadoresDePlataforma: ['lucia@venddy.test']`.

Cada solicitud comprueba la sesión y que su correo siga en la lista. Así, sacar un correo y reiniciar la API corta su acceso sin tocar la base.

**Descartado:**
- una tabla de operadores: el primero tendría que sembrarse en producción, y la semilla solo escribe en bases locales o de demostración;
- un operador con contraseña: dejaría una contraseña que custodiar para el acceso con más poder del sistema; Google ya ofrece la verificación en dos pasos.

### 3. Un solo verificador de identidad

Al comienzo de `crearApp`, `app.ts` crea un solo verificador: `dependencias.verificadorDeClientes` si la prueba lo inyecta y, si no, `verificadorDeClientes(configuracion)` (Google, local o ninguno). Lo entrega a `fidelidad` y a `plataforma`. `plataforma` declara su propio puerto `VerificadorDeOperador`, con `proveedor`, `clienteId` opcional y `verificar(credencial)`, que devuelve al menos `correo` y `nombre`, o `null`. No importa nada de `fidelidad`: el verificador cumple el puerto por su forma. Los dos módulos comparten la caché de llaves de Google.

El botón de Google se muestra directamente en `venddy.store/plataforma`, que ya es un origen autorizado: no hace falta la ventana intermedia de la carta.

La sesión usa los puertos `GeneradorDeTokens` y `Resumidor` de `compartido/aplicacion/credenciales.ts`, cumplidos por `GeneradorDeTokensAleatorios` y `ResumidorSha256`. Vence a las 12 horas, igual que la del personal, y guarda el correo en minúsculas.

**Descartado:** reutilizar las sesiones del personal o de los clientes. Las dos viven bajo el RLS de un negocio, y el operador no pertenece a ninguno.

### 4. Módulo `plataforma`

Archivos de `backend/src/modulos/plataforma/`:

| Capa | Archivo | Contenido |
|---|---|---|
| dominio | `dominio/subdominio.ts` (existe) | Suma `SUBDOMINIOS_RESERVADOS` y `esSubdominioReservado`. |
| dominio | `dominio/alta-de-negocio.ts` | `validarAltaDeNegocio`: nombre de 2 a 80 caracteres sin los espacios de los extremos, subdominio con `esSubdominioValido` y no reservado (`subdominio-reservado`), tipo `cafeteria` o `restaurante`. Devuelve el alta con el nombre recortado. |
| dominio | `dominio/vigencia.ts` | `hoyEnLima(ahora)` en `AAAA-MM-DD`, `vigenciaDe(pagadoHasta, hoy)` con 7 días de aviso y `validarPagadoHasta(fecha, diaDelAlta, hoy)`, que lanza `vigencia-no-valida`. |
| dominio | `dominio/operador.ts` | `esOperador(correo, operadores)` y `HORAS_DE_SESION_DE_OPERADOR = 12`. |
| dominio | `dominio/negocio.ts` | `Negocio` suma `pagadoHasta` (`AAAA-MM-DD`) y `creadoEn`. `RepositorioDeNegocios` suma `listar()`, `nuevoId()`, `crear(tx, negocio)`, `bloquear(tx, id)` y `cambiar(tx, id, cambio)`. |
| aplicación | `aplicacion/puertos.ts` | `VerificadorDeOperador`, `SesionDeOperador` y `RepositorioDeSesionesDeOperador` con `crear`, `buscarVigente(tokenResumen)` y `revocar(id)`. |
| aplicación | `aplicacion/operadores.casos-de-uso.ts` | `IngresoDeOperadores`: `acceso()`, `ingresar(credencial)`, `consultar(token)` y `cerrar(token)`. `consultar` exige la sesión vigente y su correo en la lista. |
| aplicación | `aplicacion/negocios.casos-de-uso.ts` | `AdministrarNegocios`: `listar()`, `crear(alta, sesion)` y `cambiar(id, cambio, sesion)`. |
| infraestructura | `infraestructura/repositorio-de-negocios.prisma.ts` (existe) | Implementa los métodos nuevos. `crear` traduce el `P2002` a `subdominio-ocupado`, como `repositorio-de-personal.prisma.ts`. |
| infraestructura | `infraestructura/repositorio-de-sesiones-de-operador.prisma.ts` | Lee y escribe `sesiones_de_operador` con el cliente Prisma, sin unidad de trabajo. |
| presentación | `presentacion/autenticacion-de-operador.ts` | Lee `Authorization: Bearer`, llama a `consultar`, deja la sesión en `res.locals.sesionDeOperador` y fija `cache-control: no-store`. |
| presentación | `presentacion/plataforma.rutas.ts` | Las siete operaciones de la decisión 11. |
| composición | `plataforma.modulo.ts` | `crearModuloPlataforma` recibe además `operadores`, `verificador` y los contratos de la decisión 5, y devuelve `buscarNegocio` y `rutas`. |

Cada archivo queda bajo las 300 líneas que exige la revisión de arquitectura.

`BuscarNegocioPorSubdominioCasoUso` no cambia de comportamiento: `NegocioPublico` pasa a ser `Pick<Negocio, 'id' | 'nombre' | 'subdominio' | 'tipo'>`.

La bitácora registra cada alta, suspensión, reactivación y pago, con el id del negocio y el de la sesión del operador. No registra el correo ni el PIN.

### 5. Contratos de otros módulos (ADR-007)

Cada módulo declara su contrato en un archivo nuevo `aplicacion/contratos-de-plataforma.ts`, lo exporta como tipo en su `index.ts` y devuelve la implementación desde su `crear...Modulo`, como `pedidos` hace con `CuentasPorCobrar` para `caja`.

| Módulo | Contrato | Implementación |
|---|---|---|
| `administracion` | `AltaDelAdministrador`: `preparar({ nombre, pin })` devuelve `AdministradorPreparado` (`nombre` y `pinResumen`); `registrar(tx, negocioId, preparado)` devuelve `{ id, nombre, rol }`. | `preparar` valida con `validarPin` y resume con `ResumidorDePin`, fuera de la transacción. `registrar` usa `RepositorioDePersonal.crear` con el rol `administrador`. |
| `administracion` | `RevocacionDelPersonal`: `revocarTodas(tx, negocioId)` | Nuevo `RepositorioDeSesiones.revocarDelNegocio(tx, negocioId)`, que marca `revocada_en` en las sesiones vigentes. |
| `pedidos` | `EstacionPrincipal`: `crear(tx, negocioId)` | `RepositorioDeEstacionesPrisma.crear(tx, negocioId, 'Cocina')`, que en un negocio sin estaciones deja el orden 0. |

`crearModuloAdministracion` devuelve además `altaDelAdministrador` y `revocacionDelPersonal`, y `crearModuloPedidos` devuelve `estacionPrincipal`. `plataforma` importa los tipos desde esos índices, solo en `aplicacion`.

`plataforma` se crea antes que `administracion` y `pedidos`, porque ellos usan `buscarNegocio`. Por eso `app.ts` le entrega funciones que llaman a esos módulos al atender la solicitud, como ya hace con `fidelidad.identificacion` para `pedidos`. `app.use(plataforma.rutas)` va después de `validadorDelContrato`, junto a `app.use(fidelidad.rutas)`.

«Alta interrumpida sin restos» hace fallar una vez `RepositorioDeEstacionesPrisma.prototype.crear` con `jest.spyOn(...).mockRejectedValueOnce(...)`. No hace falta otra dependencia inyectable.

### 6. Alta en una transacción

1. Validar en el dominio y preparar al administrador antes de abrir la transacción: el resumen scrypt tarda decenas de milisegundos.
2. Pedir el id con `SELECT uuidv7()` y abrir la unidad de trabajo con ese id. Así `app.negocio_id` queda fijado antes de la primera escritura.
3. Insertar el negocio, el administrador y la estación principal. `negocios` no tiene RLS, y las otras dos filas cumplen su política porque su `negocio_id` es el del contexto.
4. Traducir el `P2002` del insert en `negocios` a 409 `subdominio-ocupado`: además del id, el subdominio es su único índice único. Con dos altas simultáneas, la segunda espera en ese índice y falla al confirmarse la primera: no hace falta otro bloqueo.

No se escribe el tema: la carta ya resuelve el tema por defecto del tipo cuando el negocio no guardó preferencias. Los contadores de pedidos y de notas ya se crean con el primer pedido y el primer cobro.

**Descartado:**
- una función `SECURITY DEFINER` para el alta: escondería la regla en SQL y repetiría el resumen del PIN, que pertenece a `administracion`;
- crear el negocio y, en otra transacción, su administrador: un fallo dejaría un negocio en el que nadie puede entrar.

### 7. Suspensión y pago

`PATCH /api/v1/plataforma/negocios/{id}` abre la unidad de trabajo del negocio y lee su fila con `FOR UPDATE`. Después valida, cambia el estado o la fecha y, al pasar de activo a suspendido, revoca las sesiones del personal en la misma transacción.

El efecto es inmediato:
- la búsqueda por subdominio no usa caché, y la caché de 20 s de la carta se consulta solo después de resolver el negocio;
- la web pide la carta y el acceso con `no-store`;
- una conexión de Socket.IO ya abierta no recibe pedidos nuevos, porque registrar un pedido exige el negocio activo, y al reconectar su autorización falla.

`pagadoHasta` se valida en el dominio: desde el día del alta en Lima hasta un año después de hoy. La web propone el mes siguiente y la API guarda la fecha recibida. Así, repetir la solicitud da el mismo resultado y un doble toque no suma dos meses.

**Descartado:**
- `POST .../pagos` que sume un mes en el servidor: sin una clave de idempotencia, un doble toque registraría dos meses;
- la suspensión automática por atraso: apagaría la carta en pleno servicio; queda para los planes.

### 8. Lista sin datos internos

`listar` lee solo `negocios`, sin fijar el contexto de un negocio. El orden es `estado`, `pagado_hasta` y `nombre`: el enum pone `activo` antes que `suspendido`. El esquema de la respuesta cierra sus propiedades, y la validación del contrato falla si aparece un dato de más.

No hay paginación porque Venddy tendrá decenas de negocios. Si llega a 500, se agrega como en Clientes.

### 9. Web

- `src/app/plataforma/page.tsx`: `metadata` con el título «Plataforma» y `robots: { index: false, follow: false }`, como `personal/[subdominio]/page.tsx`.
- `src/proxy.ts`: suma `/plataforma` al `matcher` y a las rutas que revisa. En el subdominio de un negocio responde `new NextResponse(null, { status: 404 })`; en el dominio raíz sigue con `NextResponse.next()`.
- `src/componentes/plataforma/`:
  - `sesion-de-plataforma.tsx`, como `sesion-del-personal.tsx`, con `sessionStorage` y la clave `venddy:plataforma`;
  - `ingreso-de-plataforma.tsx`: `BotonDeGoogle` de `componentes/cuenta/boton-de-google.tsx` con el `clienteId` del acceso, la cuenta de prueba «Lucía Paredes» (`lucia@venddy.test`) con `credencialDePrueba` de `lib/api-de-clientes.ts`, o el aviso sin acceso;
  - `negocios-de-la-plataforma.tsx`: cifras, búsqueda local y filas con sus acciones;
  - `alta-de-negocio.tsx`: la hoja del alta y la de los datos para el dueño;
  - `vigencia.ts`: `textoDeVigencia(negocio, hoy)` y `mesSiguiente(fecha)`, que recorta al último día del mes. Toma `fechaDeHoy` de `componentes/reportes/fechas.ts` y escribe la fecha con `Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' })` sobre `${fecha}T12:00:00Z`, sin puntos, como ese archivo.
- `src/lib/subdominio.ts` suma `sugerirSubdominio`: quita tildes y marcas, pasa a minúsculas, cambia lo demás por guiones, quita los guiones de los extremos y corta en 63 caracteres.
- El PIN sugerido sale de `crypto.getRandomValues` y se descarta si sus seis dígitos son todos iguales o consecutivos, la misma regla de la API.
- `src/lib/api-de-plataforma.ts`: `consultarAccesoDePlataforma`, `ingresarOperador`, `consultarSesionDeOperador`, `cerrarSesionDeOperador`, `listarNegocios`, `crearNegocio` y `cambiarNegocio`, con los tipos de `tipos-api.ts` regenerados y los errores como `ErrorDeLaApi`, igual que `api-de-clientes.ts`.

**Descartado:** mostrar la plataforma desde la portada: es una herramienta interna y la portada solo lleva al panel del negocio.

### 10. Pantallas

Siguen la guía visual de la carta con los tokens por defecto de Venddy, sin el tema de un negocio:
- **Piezas:** `panel`, `botonMarca`, `botonSimple` y `campo` de `componentes/personal/estilos.ts`, y `HojaDelPersonal` para el alta y el aviso de suspensión.
- **Encabezado:** rótulo «Venddy Store · Plataforma» (`rotulo`), «Negocios» en `font-display` y `filete`. Las tres cifras van en `font-display`, como el inicio del administrador.
- **Filas:** separadas por líneas finas. La vigencia y el estado van en texto, el vencido en `text-marca-texto` y el resto en `text-tinta-suave`, sin píldoras ni tarjetas de íconos.
- **Tipo:** se elige con dos baldosas, Cafetería y Restaurante, como el consumo del último paso del pedido.
- **Datos para el dueño:** dirección del panel, administrador y PIN en `font-display`, con «Copiar datos» y el aviso «El PIN no se vuelve a mostrar. El dueño puede cambiarlo en Personal».
- **Tamaños:** se comprueba a 390 y 1280 px, con controles de al menos 44 px.

### 11. Contrato de la API

Etiqueta `Plataforma` y esquema de seguridad `sesionDeOperador` (`http`, `bearer`, «Token revocable del operador de la plataforma»). Cada operación suma `429 DemasiadasSolicitudes` y `500 ErrorInterno`, y el 400 es `SolicitudInvalida`.

| Operación | `operationId` | Cuerpo | Respuestas |
|---|---|---|---|
| `GET /api/v1/plataforma/acceso` | `consultarAccesoDePlataforma` | — | 200 `AccesoDePlataforma` |
| `POST /api/v1/plataforma/sesion` | `ingresarOperador` | `SolicitudDeSesionDeOperador` | 201 `SesionDeOperadorIniciada`, 400, 401 `CredencialNoValida`, 403 `OperadorNoAutorizado`, 503 `CuentasNoDisponibles` |
| `GET /api/v1/plataforma/sesion` | `consultarSesionDeOperador` | — | 200 `SesionDeOperador`, 401 `SesionNoValida` |
| `DELETE /api/v1/plataforma/sesion` | `cerrarSesionDeOperador` | — | 204, 401 `SesionNoValida` |
| `GET /api/v1/plataforma/negocios` | `listarNegociosDePlataforma` | — | 200 `NegociosDeLaPlataforma`, 401 `SesionNoValida` |
| `POST /api/v1/plataforma/negocios` | `crearNegocio` | `AltaDeNegocio` | 201 `NegocioCreado`, 400, 401 `SesionNoValida`, 409 `SubdominioOcupado`, 422 `AltaNoValida` |
| `PATCH /api/v1/plataforma/negocios/{id}` | `cambiarNegocio` | `CambioDeNegocio` | 200 `NegocioDePlataforma`, 400, 401 `SesionNoValida`, 404 `NoEncontrado`, 422 `VigenciaNoValida` |

Esquemas nuevos, todos con `additionalProperties: false`:
- `AccesoDePlataforma` y `SolicitudDeSesionDeOperador`: `$ref` a `AccesoDeClientes` y `SolicitudDeSesionDeCliente`, porque usan el mismo verificador.
- `OperadorDePlataforma`: `correo` (`format: email`) y `nombre`. `SesionDeOperador`: `operador` y `venceEn`. `SesionDeOperadorIniciada` suma `token` (`^[A-Za-z0-9_-]{43}$`).
- `TipoDeNegocio` (`cafeteria`, `restaurante`), `EstadoDeNegocio` (`activo`, `suspendido`) y `VigenciaDePago` (`al-dia`, `por-vencer`, `vencido`).
- `NegocioDePlataforma`: `id` (uuid), `nombre`, `subdominio` (`Subdominio`), `tipo`, `estado`, `pagadoHasta` (`format: date`), `vigencia` y `creadoEn` (`date-time`).
- `NegociosDeLaPlataforma`: `resumen` (`activos`, `porCobrar` y `suspendidos`) y `negocios`.
- `AltaDeNegocio`: `nombre` (2 a 80 caracteres, `pattern: "\\S"`), `subdominio` (`Subdominio`), `tipo` y `administrador`, con `nombre` (`NombreDePersonaOMesa`) y `pin` (`PinDelPersonal`).
- `NegocioCreado`: `negocio` (`NegocioDePlataforma`) y `administrador` (`id`, `nombre` y `rol`).
- `CambioDeNegocio`: `estado` y `pagadoHasta` opcionales, con `minProperties: 1`. Si llegan los dos, se aplican en la misma transacción.

Respuestas nuevas en `components/responses`, con el `ErrorDeDominio` que las produce:

| Respuesta | Código | Tipo |
|---|---|---|
| `OperadorNoAutorizado` (403) | `operador-no-autorizado` | `prohibido` |
| `SubdominioOcupado` (409) | `subdominio-ocupado` | `conflicto` |
| `AltaNoValida` (422) | `subdominio-reservado` y `pin-demasiado-simple` | `regla-incumplida` |
| `VigenciaNoValida` (422) | `vigencia-no-valida` | `regla-incumplida` |

`credencial-no-valida`, `cuentas-no-disponibles`, `sesion-no-valida` y `negocio-no-encontrado` ya existen y se reutilizan.

## Risks / Trade-offs

- [Una cuenta de Google de operador comprometida] → la lista es corta, la sesión dura 12 horas y la verificación en dos pasos de Google se recomienda en el README.
- [Sacar a un operador exige reiniciar la API] → es una operación rara; a cambio, la base no guarda quién es operador.
- [El operador conoce el PIN inicial] → el dueño lo cambia en Personal, y ese cambio revoca las sesiones abiertas.
- [Un pago se registra sin monto ni historial] → un error se corrige guardando otra fecha; el historial llega con los planes.
- [Cobrar a negocios en Vercel Hobby] → RC06 y RC09: la web pasa a un plan comercial antes del primer cobro real.

## Migration Plan

1. Definir `OPERADORES_DE_PLATAFORMA` en Render antes de desplegar. Sin ella nadie entra a la plataforma, y el resto funciona igual.
2. Aplicar `plataforma_de_negocios` con el rol propietario.
3. Para revertir, basta con volver al despliegue anterior: la columna con su valor por defecto y la tabla nueva no afectan al código previo.
