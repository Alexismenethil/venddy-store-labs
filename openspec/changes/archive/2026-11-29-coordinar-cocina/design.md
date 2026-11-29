# Design

## Context

El avance 4 registra el pedido con su reserva y deja un aviso en la bitácora, después de confirmar la transacción. El avance 5 agregó al personal con sesiones revocables, la matriz de permisos (`cambiar-preparacion` para preparación y administración) y el panel `/personal`. Falta que el pedido llegue a quien lo prepara y que su estado avance.

La arquitectura ya fija el camino:
- **ADR-006, DA03 y RC03:** REST consulta y recupera el estado; Socket.IO avisa después de confirmar; la reconexión relee lo persistido.
- **RC04:** salas por negocio.
- **RC05:** una sola instancia de la API.
- **EQ12:** con el aviso bloqueado, la comanda debe verse en 30 s o menos.
- **Módulo «Pedidos y cocina»:** `02-arquitectura-software/arquitectura-inicial.md` le asigna los tickets por estación y sus estados.

Lo que se reutiliza:
- `enNegocio` con RLS forzado y la unidad de trabajo del avance 4;
- `NotificadorDePedidos`, que hoy escribe en la bitácora;
- `autenticarPersonal`, `exigirPermiso` y la consulta de sesión del avance 5;
- `esOrigenPermitido` para CORS;
- el apagado ordenado;
- la relectura de 25 s del comensal.

## Goals / Non-Goals

**Goals:**
- Cada estación recibe solo lo que prepara, en la misma transacción que confirma el pedido.
- Un gesto por comanda en la cocina, y un estado del pedido que el comensal ve avanzar.
- Avisos autorizados por estación que nunca son la única vía: la relectura garantiza EQ12.
- Pantalla de cocina al nivel visual de la carta, pensada para una tablet en hora punta.

**Non-Goals:**
- Anular pedidos y retirarlos del tablero (RF-14, avance 7).
- Editar secciones y productos (avance 8).
- Avisos en tiempo real al comensal: conserva su relectura de 25 s.
- Varias instancias de la API con un adaptador compartido (RC05).

## Decisions

### 1. Estaciones y comandas dentro de `pedidos`

| Capa | Piezas |
|---|---|
| `dominio` | `Estacion` y la regla de la principal; `Comanda` con sus cambios (vista, lista, devuelta); `estadoDelPedido(comandas, entregado)` |
| `aplicacion` | `AdministrarEstaciones`, `ConsultarTablero`, `MarcarComandasVistas`, `CambiarComanda` y `EntregarPedido`; `RegistrarPedidoCasoUso` reparte las líneas; puertos `RepositorioDeEstaciones`, `RepositorioDeComandas` y `NotificadorDePedidos` ampliado |
| `infraestructura` | repositorios Prisma, `NotificadorSocketIo` y el `NotificadorEnBitacora` actual cuando no hay canal |
| `presentacion` | `cocina.rutas.ts` con `exigirPermiso('cambiar-preparacion')` y `estaciones.rutas.ts` con `exigirPermiso('configurar-catalogo-y-personal')` |

`NotificadorDePedidos` pasa a tener dos avisos: `pedidoRegistrado`, que ahora incluye sus comandas con su estación, y `comandasActualizadas`. `catalogo` amplía su contrato: la oferta suma `seccionId` y `foto`, y un `ConsultaDeSecciones` lista las secciones del negocio, visibles o no.

Las claves foráneas de `secciones_en_estacion` y `personal_en_estacion` apuntan a `secciones` y `personal`, pero solo `pedidos` escribe esas tablas.

Alternativa descartada: un módulo `cocina` aparte. La arquitectura documenta «Pedidos y cocina» como un solo módulo, y separarlo exigiría un contrato más para crear las comandas dentro de la transacción del pedido, sin una necesidad de independencia.

### 2. Estación por sección, resuelta al registrar

| Tabla | Clave | Contenido |
|---|---|---|
| `estaciones` | `id`; único `(negocio_id, lower(nombre))` | nombre, orden y si está activa |
| `secciones_en_estacion` | `(negocio_id, seccion_id)` | la estación que prepara la sección |
| `personal_en_estacion` | `(negocio_id, estacion_id, personal_id)` | quién de preparación ve la estación |
| `comandas` | `id`; único `(negocio_id, pedido_id, estacion_id)` | estado, `creada_en`, `vista_en` y `lista_en` |

Dentro de la transacción del pedido, `RegistrarPedidoCasoUso`:
1. lee la oferta con la sección y la foto de cada producto;
2. resuelve la estación de cada sección, o la principal si no tiene;
3. guarda cada línea con su estación y su foto;
4. inserta una comanda por estación.

Un reintento devuelve el pedido confirmado sin tocar sus comandas.

Alternativas descartadas:
- **Estación por producto:** pide más configuración al dueño, y la sección ya agrupa lo que se prepara junto. El avance 8 puede sumar una excepción por producto con la misma regla.
- **Crear las comandas al recibir el aviso:** si el proceso cae entre confirmar y avisar, el pedido quedaría sin comandas. EQ12 se apoya en comandas persistidas.

### 3. Estado del pedido según sus comandas

| Comandas del pedido | Estado |
|---|---|
| ninguna vista ni lista | `recibido` |
| alguna vista o lista, no todas listas | `en_preparacion` |
| todas listas | `listo` |
| entrega registrada | `entregado` (final) |

`anulado` (avance 7) también es final. `estadoDelPedido` es una función pura del dominio, probada fila por fila.

Cada cambio corre en `enNegocio`:
1. bloquea el pedido con `SELECT ... FOR UPDATE`;
2. cambia la comanda con una condición sobre su estado;
3. recalcula y guarda el estado del pedido.

Si dos estaciones terminan a la vez, la segunda espera el bloqueo y ve la primera comanda ya lista, así que el pedido queda `listo`. Toda escritura bloquea primero los pedidos, en orden de `id`, y después sus comandas; así no hay bloqueos cruzados.

Alternativas descartadas:
- **Versión con reintento optimista:** más código para el mismo resultado con 24 cambios por minuto.
- **Calcular el estado al leer:** el comensal y los reportes lo releerían siempre, y `entregado` y `anulado` no se deducen de las comandas.

### 4. La comanda vista como acuse de recibo

Después de mostrar el tablero, la pantalla envía `POST /cocina/vistas` con las comandas nuevas. La API:
- guarda `vista_en = now()` solo donde está vacía y la estación es de la sesión;
- bloquea esos pedidos y pasa los `recibido` a `en_preparacion`.

Así el comensal sabe que la cocina ya tiene su pedido, sin pedirle un toque más a nadie. Además, `vista_en - creada_en` deja en la base la medida de EQ12.

Alternativas descartadas:
- **Un botón «Empezar» por comanda:** son dos gestos por pedido en hora punta; la guía de la cocina pide uno.
- **Marcar al leer el tablero:** un GET no cambia estado; una precarga o una consulta del administrador marcarían comandas que nadie vio.

La pantalla del administrador también acusa recibo: si alguien del negocio vio la comanda, el pedido ya no está perdido.

### 5. Un solo gesto y el despacho

| Gesto | Cambio |
|---|---|
| «Listo» | comanda `pendiente → lista` |
| «Deshacer» o «Devolver» | comanda `lista → pendiente` |
| «Entregar» | pedido `listo → entregado` |

`PUT` recibe el estado de destino. Un toque repetido o un reintento tras perder la respuesta da el mismo resultado, 200 sin cambios y sin aviso, así que no hace falta clave de idempotencia. Un pedido `entregado` o `anulado` rechaza cambios con 409 `pedido-cerrado`.

El despacho muestra las comandas listas de las últimas 12 horas, la misma ventana de «Mis pedidos». Un pedido de varias estaciones dice cuál falta.

### 6. Socket.IO autorizado con la sesión del avance 5

El canal vive en `compartido/infraestructura/tiempo-real.ts`, porque caja (avance 7) usará el mismo servidor con sus salas.
- **Ciclo de vida:** la raíz de composición crea el canal, se lo entrega a `crearApp`, y le da la función que autoriza ya con los módulos armados. `servidor.ts` lo adjunta al servidor HTTP después de escuchar, y el apagado ordenado lo cierra primero.
- **Saludo:** `auth: { subdominio, token }`, nunca en la URL, para que el token no llegue a los registros de acceso.
  - Un token sin el formato de 43 caracteres se rechaza sin consultar la base.
  - La autorización resuelve el negocio, consulta la sesión, exige `cambiar-preparacion` y lee las estaciones visibles.
- **Salas:** `estacion:<id>`. El UUID v7 no se repite entre negocios. El administrador entra a todas las estaciones activas de su negocio.
- **Avisos:** `comanda:nueva` y `comanda:actualizada` con `{ comandaId, pedidoId, numero, estado }`.
- **El cliente no habla:** el servidor no registra eventos del cliente y fija `maxHttpBufferSize` en 1 KB.
- **CORS:** la misma regla `esOrigenPermitido` de REST.
- **Revisión cada 30 s:** repite la autorización de cada conexión. Desconecta con el código del problema, o une y quita salas según las estaciones actuales. El intervalo se inyecta para las pruebas.

Alternativas descartadas:
- **SSE:** RC02 y ADR-006 eligen Socket.IO, que además reconecta con espera creciente y cae a sondeo HTTP si una red bloquea WebSocket.
- **Mandar la comanda completa en el aviso:** serían dos fuentes de verdad. La relectura por REST es el único camino que muestra datos (RC03).
- **Sesión en cookie:** la web guarda el token en `sessionStorage` desde el avance 5. La cookie HttpOnly llega en el Sprint 3, con la web y la API en el mismo sitio.
- **Adaptador de Redis o PostgreSQL:** con una instancia no hace falta (RC05). `@socket.io/postgres-adapter`, con LISTEN y NOTIFY, es el camino cuando haya dos.

### 7. Relectura de respaldo y medición de EQ12

El hook `useTablero` relee `GET /cocina`:
- al montar, al conectarse o reconectarse el canal, al volver a estar visible y al recuperar la red;
- cada 25 s mientras la pestaña está visible;
- después de un aviso, agrupando los que llegan en 150 ms.

Además:
- un contador de lecturas descarta respuestas anteriores al último cambio optimista;
- las escrituras pasan por una sola cola, en orden, así «Listo» y «Deshacer» llegan como se tocaron;
- después de cada lectura envía las vistas de las comandas mostradas por primera vez, según el filtro de estación del dispositivo;
- un 401 vuelve al ingreso por `SesionDelPersonal`, y «Cerrar sesión» desconecta el canal.

Los 25 s más el tiempo de lectura quedan bajo los 30 s de EQ12. Es el mismo intervalo del comensal en el perfil de carga.

Evidencia: Playwright bloquea el WebSocket con `page.routeWebSocket` y el sondeo con `page.route('**/socket.io/**')`. Mide desde el 201 del pedido hasta la comanda visible, y lee `vistaEn - creadaEn` en la API. Se registran tres ejecuciones.

### 8. Contrato OpenAPI

Todas las rutas cuelgan de `/api/v1/negocios/{subdominio}` y usan el esquema `sesionDePersonal`.

| Método y ruta | Permiso | Respuestas específicas |
|---|---|---|
| `GET /estaciones` | `configurar-catalogo-y-personal` | 200, 401, 403 |
| `POST /estaciones` | `configurar-catalogo-y-personal` | 201, 401, 403, 409 |
| `PATCH /estaciones/{id}` | `configurar-catalogo-y-personal` | 200, 401, 403, 404, 409, 422 |
| `GET /cocina` | `cambiar-preparacion` | 200, 401, 403 |
| `POST /cocina/vistas` | `cambiar-preparacion` | 204, 401, 403 |
| `PUT /cocina/comandas/{id}/estado` | `cambiar-preparacion` | 200, 401, 403, 404, 409 |
| `POST /cocina/pedidos/{id}/entrega` | `cambiar-preparacion` | 200, 401, 403, 404, 409 |

- **Esquemas:** `Estacion`, `EstacionesDelNegocio`, `CambioDeEstacion`, `TableroDeCocina` (con `ahora`), `ComandaDeCocina`, `LineaDeComanda` (cantidad, producto, tamaño, sabores, extras, nota y foto), `VistasDeComandas` y `CambioDeComanda`.
- **Problemas nuevos:** `estacion-no-encontrada` (404), `estacion-en-uso` (409), `asignacion-no-valida` (422), `comanda-no-encontrada` (404), `pedido-cerrado` (409) y `pedido-no-listo` (409).
- **Problemas reutilizados:** `nombre-en-uso`, `pedido-no-encontrado`, `permiso-denegado` y `sesion-no-valida`.
- **Avisos:** se documentan con su contenido en `diseño-interno-de-modulos.md`. Se descarta AsyncAPI: sería un segundo contrato para dos eventos.

### 9. Índices, consultas y caché

- `comandas (negocio_id, estacion_id, estado, creada_en)` sirve al tablero; `comandas (negocio_id, pedido_id)` sirve al recálculo del pedido.
- `personal_en_estacion (negocio_id, personal_id)` sirve a la autorización del canal.
- El tablero hace dos consultas, sin N+1:
  1. las comandas de las estaciones de la sesión con `estado = 'pendiente' OR lista_en > now() - interval '12 hours'`, unidas a su pedido sin los `anulado`;
  2. las líneas por `(negocio_id, pedido_id, estacion_id)`.
- Sin caché: RC07 y EQ12 piden el estado persistido. Con el perfil de carga (cocina y caja 2/s) basta la consulta indexada, y el avance 9 la mide con k6.

### 10. Pantalla de la cocina según la guía visual

La guía de la carta (`guia-visual-de-la-carta`: papel, jerarquía editorial, líneas finas, mucho aire) se traduce a una tablet de cocina con los mismos tokens del tema y las utilidades de `globals.css` (`rotulo`, `filete`, `toque`, `entra`, `cambia`, `latido`).

| Pieza | Diseño |
|---|---|
| Marco | Alto fijo (`h-dvh`); solo la cola se desplaza, así marcar no mueve nada bajo el dedo. |
| Barra superior | Monograma y negocio; filtro de estación si hay más de una, guardado por dispositivo; estado del canal («En vivo» con latido, «Reconectando…», «Sin canal: relee cada 25 s»); sonido; «Despacho (N)» en pantallas angostas; persona y «Salir». |
| Contador | «3 pedidos en cola · 12 despachados», con la cifra que cambia al moverse. |
| Comanda | Papel de impresora térmica sobre `superficie`, con bordes dentados y filetes punteados.<br>Cabecera con el negocio y la hora (`es-PE`, `America/Lima`); número grande en `font-display`, mesa y espera tabular.<br>Líneas con la cantidad grande, foto de 48 px, producto, tamaño, sabores en `marca-texto`, extras con «+» y nota entre comillas con filete lateral.<br>Un botón «Listo» de 56 px a todo el ancho en `marca`. |
| Movimiento | La comanda nueva entra como papel que se imprime, con un anillo en `acento` 10 s.<br>«Listo» la sella y la manda volando al despacho, y su hueco se cierra.<br>Con movimiento reducido todo pasa a un fundido. |
| Despacho | Columna lateral desde `lg` y hoja inferior en pantallas angostas. Cada fila lleva número, mesa, hora de listo y «Entregar» o «Falta Barra», más «Devolver». |
| Deshacer | Aviso flotante de 8 s con una barra que se vacía. |
| Estados vacíos | «Todo al día» con su icono, y dos papeles en blanco mientras carga. |
| Espera | Sin color hasta los 6 min; demora (ámbar) desde los 6 y crítica (rojo) desde los 12.<br>Son dos colores fijos con su propio texto, AA en las seis paletas. La espera usa `ahora` de la API, no el reloj de la tablet. |
| Sonido | Campanilla y tono de demora sintetizados con Web Audio, sin archivos. Se arman con el primer toque y el interruptor se guarda en el dispositivo. |
| Pantalla encendida | `navigator.wakeLock.request('screen')`, que se vuelve a pedir al volver a ser visible. |
| Accesibilidad | `aria-live="polite"` anuncia una vez «Comanda 12, Mesa 4»; botones con nombre («Marcar lista la comanda 12»); objetivos de 44 px o más. |

Piezas en `src/componentes/cocina/`:
- `cocina-del-negocio.tsx`;
- `barra-de-cocina.tsx`;
- `comanda.tsx`;
- `despacho.tsx`;
- `aviso-para-deshacer.tsx`;
- `use-tablero.ts`;
- `sonido.ts`.

La conexión vive en `src/lib/canal-de-cocina.ts`. Solo la importa la web del personal, así la carta no carga `socket.io-client`.

### 11. Estaciones en el panel

La sección Estaciones sigue el estilo de Mesas (`panel`, `botonMarca`):
- una tarjeta por estación, con el nombre editable y la marca «Principal»;
- en cada tarjeta, sus secciones y el personal de preparación activo, con interruptores que salen de `GET /personal`;
- «Desactivar» en cada tarjeta, que muestra el problema `estacion-en-uso` si aplica;
- debajo, cada sección con un selector de estación, y «Nueva estación».

Para preparación, el panel es la cocina. Para el administrador, Cocina es la primera de sus secciones.

### 12. Pruebas

| Nivel | Pruebas |
|---|---|
| Dominio | `estadoDelPedido` fila por fila, cambios de la comanda y estación principal |
| Integración con PostgreSQL | reparto, estaciones, tablero, vistas, cambios y entrega; «Dos estaciones terminan a la vez» con 20 rondas, en tres ejecuciones seguidas |
| Socket.IO | servidor HTTP real en un puerto libre con `socket.io-client`; revisión con un intervalo corto inyectado |
| Web con Jest | tablero con la API y el canal simulados: deshacer, entrega, relectura, sonido, demora y estaciones |
| Playwright | «Comanda nueva en la cocina» y «Comanda perdida visible en 30 s» |

Los recorridos de cocina usan Café Alameda y una mesa propia creada por la API. Así no confirman como vistos los pedidos de los recorridos de la carta, que usan Dulce Portal.

## Risks / Trade-offs

- **Una instancia (RC05):** un despliegue desconecta las pantallas; al volver, reconectan y releen. Mientras la API está caída no hay tablero; AC07 sigue por validar.
- **Revocación en el canal:** tarda hasta 30 s. Cualquier operación REST ya falla al instante (EQ02), y los avisos solo llevan identificadores.
- **Acuse desde el administrador:** su pantalla también marca comandas vistas, así que el comensal puede ver «En preparación» con la tablet apagada. La comanda sigue pendiente y visible para su estación.
- **Sonido bloqueado:** el navegador no deja sonar hasta el primer gesto; la barra pide un toque. Ninguna señal depende solo del sonido.
- **Comandas viejas:** una pendiente nunca sale del tablero por antigüedad; un pedido olvidado tiene que verse.

## Migration Plan

1. **Cambio de esquema `cocina_por_estaciones`:**
   - el enum `estado_de_comanda` y las tablas `estaciones`, `secciones_en_estacion`, `personal_en_estacion` y `comandas`;
   - `lineas_de_pedido.estacion_id`, que queda `NOT NULL` después de completarla, y `lineas_de_pedido.foto`;
   - RLS forzado y `aislar_por_negocio`;
   - permisos de `venddy_app`, con DELETE solo en `personal_en_estacion`;
   - datos existentes: «Cocina» en cada negocio, las líneas en Cocina y una comanda por pedido, `lista` si el pedido ya estaba `listo` o `entregado`.
2. **Semilla:**
   - Barra en Dulce Portal con Helados y Bebidas;
   - Jorge, de preparación, con un PIN de prueba;
   - María en Cocina y Jorge en Barra;
   - los PIN de María y Jorge en `frontend/e2e/ayuda/personal.ts`.
3. **Dependencias:** `socket.io` 4.8.4 en el backend y `socket.io-client` 4.8.4 en el frontend. No hay variables de entorno nuevas: se usan `ORIGEN_WEB` y `NEXT_PUBLIC_API_URL`.
4. **Reversión:** el código puede volver al avance 5. Las tablas nuevas quedan sin uso y las líneas conservan su estación.
