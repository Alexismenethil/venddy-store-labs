# Design

## Context

- **Backend:** los módulos `plataforma` y `catalogo` siguen Clean Architecture, con Prisma 7 sobre el pool `pg`. `enNegocio` abre una transacción y fija `app.negocio_id`, y RLS forzado aplica `aislar_por_negocio` a cada tabla con `negocio_id`. La carta se sirve desde una caché de 20 s, que no es autoritativa (ADR-003, RC07).
- **Bitácora:** pino censura `req.headers.authorization` y `cookie`. Las demás cabeceras se registran.
- **Límite actual:** `express-rate-limit` cuenta por IP, 600 por minuto.
- **Reglas de arquitectura:** `dominio` y `aplicacion` no importan paquetes externos ni módulos de Node. Un módulo usa a otro solo por su `index.ts`, y `compartido` no depende de ningún módulo.
- **Web:** la carta del avance 3 es un componente cliente con la hoja sobre `<dialog>` y `?producto`. Los datos llegan por `consultarCarta` en el servidor.
- **Sprint 1:** define la secuencia del registro (`diseño-interno-de-modulos.md`), la unidad de trabajo (ADR-007) y el perfil de carga: 8 pedidos/min y seguimiento de 10/s con relectura cada 25 s.

Ver `proposal.md` para el porqué y las specs para el comportamiento.

## Goals / Non-Goals

**Goals:**

- Un pedido, su reserva y su clave nacen o fallan juntos en una transacción de PostgreSQL.
- Cada módulo escribe solo sus tablas, coordinados por la unidad de trabajo.
- Ningún token ni clave de seguimiento queda en claro en la base, en una URL de servidor o en la bitácora.

**Non-Goals:**

- Cambios de estado, comandas y tiempo real (avance 6).
- Cobro, anulación y devolución de stock (avance 7).
- Administración de mesas y de existencias (avances 5 y 8).

## Decisions

### 1. Rutas del comensal bajo el negocio, con credenciales Bearer

| Ruta | Credencial | Respuestas |
|---|---|---|
| `GET /api/v1/negocios/{subdominio}/mesa` | `Bearer <token de mesa>` | 200, 401, 404 |
| `POST /api/v1/negocios/{subdominio}/pedidos` | `Bearer <token de mesa>` e `Idempotency-Key` | 201, 200, 400, 401, 404, 409, 422, 429 |
| `GET /api/v1/negocios/{subdominio}/pedidos/{id}` | `Bearer <clave de seguimiento>` | 200, 404 |

El negocio sale del subdominio, como en la carta. Las credenciales van en `Authorization` porque la bitácora ya la censura, y en OpenAPI son dos esquemas `http bearer`: `tokenDeMesa` y `claveDeSeguimiento`. Una credencial ausente responde igual que una inválida.

Las rutas del personal (avances 5 a 7) tomarán el negocio de la sesión, bajo `/api/v1/pedidos`.

Alternativas descartadas:
- **Token en la URL de la API:** queda en bitácoras y en cachés intermedias.
- **Cabeceras propias:** exigen ampliar la censura y no siguen el estándar.

### 2. Token de mesa en el fragmento del QR

- El token tiene 32 bytes aleatorios en base64url (43 caracteres).
- La tabla `mesas` guarda su resumen SHA-256 con un índice único `(negocio_id, token_resumen)`. Regenerar el token (avance 5) cambia el resumen e invalida el QR anterior.
- El QR apunta a `https://<subdominio>.venddy.store/#mesa=<token>`. El navegador no envía el fragmento al servidor.
- La web guarda el token en `sessionStorage`, lo quita de la dirección con `history.replaceState` y verifica la mesa con `GET .../mesa`.
- Una pestaña nueva sin QR no tiene mesa. Así se evita pedir hoy para la mesa de ayer.

Alternativas descartadas:
- **`?mesa=` en la URL:** llega a las bitácoras de la web y al `Referer`.
- **Cookie o `localStorage`:** sobrevive entre días y pestañas.

### 3. Módulos y unidad de trabajo (ADR-007)

| Pieza | Módulo y capa |
|---|---|
| `UnidadDeTrabajo` y el tipo opaco `Transaccion` | `compartido/aplicacion` |
| `UnidadDeTrabajoPrisma`, sobre `enNegocio` en `ReadCommitted` con `maxWait` y `timeout` explícitos | `compartido/infraestructura` |
| `Mesa`, `Pedido`, `LineaDePedido`, estados y motivos de rechazo; el cálculo del total es puro | `pedidos/dominio` |
| `VerificarMesaCasoUso`, `RegistrarPedidoCasoUso` y `ConsultarPedidoCasoUso`; puertos `RepositorioDePedidos`, `RepositorioDeMesas`, `Resumidor`, `FirmaDeSeguimiento` y `NotificadorDePedidos` | `pedidos/aplicacion` |
| Repositorios Prisma, `ResumidorSha256`, `FirmaDeSeguimientoHmac` y `NotificadorEnBitacora` | `pedidos/infraestructura` |
| Rutas, límite por mesa y traducción de errores a problemas | `pedidos/presentacion` |
| Contrato `ConsultaDeOferta` (lee en la transacción recibida, sin caché), exportado por `index.ts` | `catalogo` |
| `Existencia` y `Reserva`; contrato `ReservaDeExistencias` por `index.ts`, con su adaptador Prisma | `inventario` (dominio, aplicación e infraestructura; sin rutas por ahora) |

`pedidos/aplicacion` importa los contratos de `catalogo` e `inventario` solo desde sus `index.ts`. Cada repositorio convierte `Transaccion` en el cliente de Prisma dentro de su infraestructura. `app.ts` compone los módulos.

Alternativas descartadas:
- **Un repositorio de pedidos que escribe stock y lee catálogo:** rompe ADR-007.
- **Saga u outbox:** innecesarios con una sola base.

### 4. Transacción del pedido

`RegistrarPedidoCasoUso` sigue estos pasos:
1. La presentación valida el contrato y calcula el resumen del token. La huella es el SHA-256 del JSON canónico de `{ mesa, lineas }`, con los ids de sabores y toppings ordenados.
2. Abre la unidad de trabajo del negocio.
3. Verifica la mesa por el resumen. Si no existe, lanza `mesa-no-valida`.
4. Reclama la clave:
   - `DELETE` de esa clave si está vencida;
   - luego `INSERT ... ON CONFLICT DO NOTHING RETURNING`.
   - Si no inserta, lee la fila: con la misma huella devuelve su pedido (200); con otra, lanza `clave-de-idempotencia-reutilizada`.
5. Lee la oferta vigente de catálogo para los productos pedidos.
6. `Pedido.crear` valida todas las líneas y calcula precios y total. Si hay rechazos, lanza `pedido-rechazado` con todos ellos.
7. Pide a inventario reservar las cantidades:
   - agrupadas por existencia y en orden ascendente de id, para no crear interbloqueos;
   - cada una con `UPDATE existencias SET cantidad = cantidad - n WHERE id = ? AND cantidad >= n`.
   - Si alguna afecta 0 filas, lanza `stock-insuficiente` en las líneas que la usan.
8. Toma el número con `INSERT INTO contadores_de_pedidos ... ON CONFLICT (negocio_id) DO UPDATE SET ultimo = ultimo + 1 RETURNING ultimo`.
9. Inserta el pedido y sus líneas, la reserva y sus movimientos, y completa `pedido_id` en la clave.
10. Confirma. Después avisa, y un fallo del aviso solo se registra en la bitácora.

Cualquier error lanzado revierte todo, así que no hay reservas parciales.

**Concurrencia, con `READ COMMITTED`:**
- Un duplicado espera en el índice único de la clave hasta que la primera transacción termine. Si esta confirmó, `DO NOTHING` y la lectura siguiente ven la fila; si revirtió, el duplicado inserta y continúa.
- Dos pedidos por la última unidad: el segundo espera el bloqueo de la fila y reevalúa `cantidad >= n` sobre la versión confirmada.

**Caché:** la oferta se lee de PostgreSQL y no de la caché de la carta. El servidor confirma precio y stock (ADR-003).

Alternativas descartadas:
- **`SERIALIZABLE`:** obliga a reintentar transacciones sin mejorar estas dos garantías.
- **`SELECT ... FOR UPDATE` y luego validar:** suma ida y vuelta.
- **Comprobar la clave después de crear el pedido:** duplica pedidos bajo concurrencia.

### 5. Idempotencia

`claves_de_idempotencia` tiene:
- clave primaria `(negocio_id, clave)`;
- `huella char(64)` y `pedido_id`;
- `vence_en = now() + 24 h`.

El cuerpo repetido es el mismo porque la web reenvía el mismo JSON, y la huella incluye la mesa: la misma clave desde otra mesa es otro contenido. En la réplica, la clave de seguimiento se recalcula (decisión 8), sin guardar la respuesta. Las claves vencidas se borran al reclamar la misma clave; una purga periódica queda para cuando el volumen lo pida.

Alternativas descartadas:
- **Caché en memoria:** se pierde al reiniciar y no comparte transacción con el pedido.
- **Guardar la respuesta completa:** guardaría la clave de seguimiento en claro.

### 6. Existencias y reserva

- **`existencias`:** `producto_id` o `topping_id` (`CHECK num_nonnulls(...) = 1`), únicos por negocio, y `cantidad int CHECK (cantidad >= 0)`. El `CHECK` es la última defensa contra stock negativo. Sin fila, el artículo no controla stock. Un topping incluido o extra consume 1 por unidad pedida.
- **`reservas`:** una por pedido (`UNIQUE (negocio_id, pedido_id)`), lo que permite contar «1 reserva» en EQ03.
- **`movimientos_de_existencia`:** `cantidad` con signo, `motivo` (`reserva`) y `reserva_id`. Los avances 7 y 8 agregan los motivos de devolución y ajuste con su autor.

Hasta el avance 8, la carta no marca agotado por stock. La hoja de envío muestra el rechazo por línea.

Alternativa descartada: stock dentro de las tablas de catálogo, porque mezcla módulos y deja la reserva sin historial.

### 7. Modelo del pedido

- **`pedidos`:** `numero` único por negocio, `mesa_id`, `estado` y `total_centimos`. El enum `estado_de_pedido` tiene `recibido`, `en_preparacion`, `listo`, `entregado` y `anulado`; este avance solo crea `recibido`.
- **`lineas_de_pedido`:** copias de los nombres de producto y tamaño, `precio_unitario_centimos`, `cantidad` (1 a 20), `nota` (hasta 140), `subtotal_centimos`, y `sabores` y `toppings` en `jsonb` con nombre, precio e `incluido`.
- **Límites:** hasta 30 líneas, 10 sabores y 10 toppings por línea.

Las copias conservan el pedido aunque el catálogo cambie, así que las líneas no tienen clave foránea al catálogo. `CHECK` cuida los importes no negativos y la cantidad.

Alternativa descartada: tablas para sabores y toppings elegidos. Son copias inmutables, y `jsonb` evita dos tablas más con RLS.

### 8. Clave de seguimiento con HMAC

- `clave = base64url(HMAC-SHA256(SECRETO_DE_SEGUIMIENTO, negocioId + ':' + pedidoId))`.
- No se guarda. La respuesta 201 y la réplica 200 la recalculan.
- `GET .../pedidos/{id}` la compara en tiempo constante. Una clave incorrecta, un pedido inexistente y uno de otro negocio responden el mismo 404.
- Rotar el secreto invalida los enlaces de seguimiento, lo que es aceptable para pedidos del día.

Alternativas descartadas:
- **Guardar la clave en claro o su resumen:** en claro es un secreto en reposo, y con solo el resumen la réplica no puede devolverla.
- **El UUID del pedido como permiso:** se filtra en URLs y bitácoras.

### 9. Límite por mesa

En la ruta `POST`, una instancia de `express-rate-limit`:
- cuenta por `negocio + resumen del token`;
- toma su límite de `PEDIDOS_POR_MINUTO_POR_MESA` (10 por defecto);
- guarda los contadores en memoria, porque hay una sola instancia (RC05);
- responde 429 con `demasiados-pedidos` y `retry-after`.

El límite general por IP sigue activo.

Alternativa descartada: limitar los pedidos por IP, porque todo el wifi de un local comparte una.

### 10. Aviso después de confirmar

El puerto es `NotificadorDePedidos.pedidoRegistrado({ negocioId, pedidoId, numero, mesa })`. Su adaptador de este avance escribe `pedido-registrado` en la bitácora, sin token ni clave, y el avance 6 lo reemplaza por Socket.IO sin tocar el caso de uso.

Alternativa descartada: una tabla outbox. ADR-006 ya recupera por REST los avisos perdidos.

### 11. Contrato OpenAPI

- **Esquemas nuevos:**
  - `SolicitudDePedido`: `lineas`, cada una con `productoId`, `tamanoId`, `cantidad`, `saborIds`, `toppingIds` y `nota`, todo con `additionalProperties: false`;
  - `PedidoDelComensal`, con `seguimiento` solo en `POST`;
  - `MesaDelComensal`;
  - `LineaRechazada` (`indice` y `motivo`).
- **Problemas nuevos:** `mesa-no-valida` (401), `pedido-rechazado` (422, con `lineas`), `clave-de-idempotencia-reutilizada` (409), `demasiados-pedidos` (429) y `pedido-no-encontrado` (404).
- La respuesta 201 trae `Location`. Los tipos del frontend se regeneran con `npm run tipos:api`.

### 12. Pedido en la web

| Pieza | Responsabilidad |
|---|---|
| `src/lib/api.ts` | Usa `API_URL` en el servidor y `NEXT_PUBLIC_API_URL` en el navegador; agrega `verificarMesa`, `registrarPedido` y `consultarPedido`; el plazo de confirmar es 10 s. |
| `componentes/pedido/mesa-del-qr.tsx` | Lee `#mesa=`, guarda el token en `sessionStorage` (`venddy:mesa`), verifica la mesa y muestra la mesa o el aviso. |
| `componentes/pedido/pedido-de-la-pestana.tsx` | Contexto y reductor con líneas, total tentativo e intento de envío `{ huella, clave }` en `sessionStorage` (`venddy:pedido`). La clave se crea con `crypto.randomUUID()` y se reutiliza mientras la huella no cambie. |
| `componentes/pedido/barra-del-pedido.tsx` y `hoja-del-pedido.tsx` | Barra «Ver mi pedido» y revisión con envío, reintento y líneas rechazadas. |
| `componentes/pedido/mis-pedidos.tsx` | Pedidos en `localStorage` (`venddy:mis-pedidos`, 12 h): id, número y clave de seguimiento. Consulta al montar, en `online` y cada 25 s con la página visible. |

El navegador llama a la API directo, y CORS ya acepta los subdominios del origen web. Así el límite por IP ve la IP del comensal. El almacenamiento es por origen, así que cada subdominio tiene el suyo.

El total de la web es tentativo y se rotula así; el confirmado es el de la API (RF-04).

Alternativa descartada: Route Handlers de Next como intermediario. Todas las solicitudes saldrían de la IP de la web y sumarían un salto.

### 13. Pantallas según la guía visual

Siguen los tokens y componentes de la guía y su referencia. Todo color, sombra y línea sale de las variables del tema; los únicos valores fijos son el velo oscuro y el texto claro sobre las fotos.

- **Sistema compartido (`globals.css`):** escala tipográfica con nombres de oficio (`sello`, `nota`, `realce`, `voz`, `cifra`, `tema`, `total`), márgenes fluidos (`margen`, `seccion`, `bloque`), sombras teñidas con el papel del negocio y las utilidades `rotulo` (versalita), `filete` (hilo con rombo), `cristal`, `toque` (44 px de zona táctil) y `cifra-de-agua`.
- **Carta:**
  - portada con el monograma del negocio, el rótulo «La carta de la casa», el nombre en display, el filete y la mesa en una pastilla;
  - secciones en una cápsula de cristal flotante con miniaturas, que no muestra barra de desplazamiento;
  - cada sección con el número en itálica, el número grande como marca de agua desde tableta y un fondo alterno;
  - tarjetas con sombra en lugar de borde, «+» del acento sobre la foto y el precio al pie: «DESDE», un hilo y el monto.
- **Hoja de producto:** foto a sangre con velos arriba y abajo, nombre en display, estado «Disponible» y un borde curvo hacia el panel. El panel suma, en orden:
  - TAMAÑOS: tarjetas con su precio y una marca al elegirlas;
  - SABORES: pastillas con la foto o la inicial y el contador «N/M»;
  - EXTRAS: lista con casillas propias, «Incluido» o «+ S/ 2.00»;
  - CANTIDAD: «Máximo 20 por pedido», con un selector − / + de 44 px;
  - MENSAJE (OPCIONAL): marcador «Sin maní, por favor…» y contador «0/140».
- **Pie fijo de la hoja:** TOTAL en display, que se anima al cambiar, y el botón «Agregar al pedido» en versalitas con el color de marca.
- **Barra «Ver mi pedido»:** píldora flotante abajo al centro con las dos últimas miniaturas superpuestas, «N productos» en versalitas y el total en display. Se encoge un instante al recibir un producto y se oculta si no hay líneas ni pedidos.
- **Hoja «Tu pedido»:** cabecera con «N productos seleccionados», la mesa, líneas con miniatura, opciones, selector compacto, «Quitar» y subtotal, la nota «El total se confirma al enviar» y «Enviar pedido». Al confirmar muestra una tarjeta de marca con «Pedido N.º 8 recibido».
- **Mis pedidos:** tarjetas con número, hora, total, estado y una barra de cuatro pasos (recibido, en preparación, listo, entregado).
- **Movimiento:** las hojas suben con `@starting-style`, las tarjetas aparecen al entrar en pantalla con `animation-timeline: view()`, y nada de eso corre con movimiento reducido.
- **Accesibilidad:**
  - `fieldset` y `legend` por grupo;
  - `aria-live="polite"` para «Agregado al pedido» y los cambios de estado;
  - el foco vuelve al botón que abrió cada hoja;
  - movimiento reducido.

### 14. Pruebas y medición

**Jest unitario:** el dominio (`Pedido.crear` y los motivos de rechazo) y la configuración.

**Integración con PostgreSQL:** las rutas y escenarios de `pedido-por-qr` y `seguimiento-del-pedido`.
- «Mil reintentos concurrentes» llama al caso de uso con la unidad de trabajo real: 1 000 registros, 50 a la vez. Comprueba por SQL 1 pedido, 1 reserva, 1 movimiento, la existencia y ninguna clave sin pedido.
- «Última unidad disputada» lanza dos registros a la vez.

**Jest y Testing Library en la web:**
- «Total de la hoja», «Sabores requeridos», «Barra del pedido» y «Carta sin mesa»;
- «Clave nueva al cambiar el pedido», «Líneas rechazadas marcadas» y «Estado al reconectar», con un doble de la API.

**Playwright, con la semilla:**
- «Mesa desde el código QR», «Código QR no válido» y «Pedido conservado al recargar»;
- «Reintento tras perder la respuesta»: `page.route` deja pasar el primer `POST` con `route.fetch()`, guarda su cuerpo y aborta la entrega;
- «Estado recuperado al recargar».

**k6 (`pedido.k6.js`):**
- 16 pedidos/min y seguimiento a 20/s durante 2 min (el doble del perfil), más una ráfaga de reintentos con una misma clave;
- el ensayo eleva `PEDIDOS_POR_MINUTO_POR_MESA`;
- después, comprobaciones SQL de EQ03.

Los resultados van a «Mediciones registradas».

## Risks / Trade-offs

- [Muchas transacciones esperando conexión con un pool de 10] → La unidad de trabajo fija `maxWait` y `timeout` para escrituras. La prueba de 1 000 usa 50 a la vez, y k6 mide con el doble del perfil.
- [Los tokens de la semilla están en un repositorio público] → Son datos ficticios de una base que se borra antes de producción. Allí las mesas se crean y regeneran desde la administración del avance 5.
- [La carta muestra disponible un producto sin stock hasta el avance 8] → El envío lo rechaza por línea con «Sin stock suficiente», sin reservar nada.
- [Un precio puede cambiar entre ver la carta y enviar] → El total confirmado es el de la API, y la confirmación lo muestra.
- [Una pestaña sin QR no tiene mesa] → La carta explica que hay que escanear el código de la mesa.
- [Con la carta en el servidor, el límite por IP agrupa visitas] → Sigue el riesgo del avance 3. Los pedidos y el seguimiento van directo desde el navegador, con la IP del comensal.

## Migration Plan

1. Cambio de esquema `pedidos_por_qr`: 8 tablas con sus `CHECK` e índices, `aislar_por_negocio` en cada una y permisos mínimos de `venddy_app`:
   - `SELECT` en `mesas`;
   - `SELECT` e `INSERT` en pedidos, líneas, reservas y movimientos;
   - además `UPDATE` en existencias y contadores;
   - en claves, también `UPDATE` y `DELETE`.
2. Semilla: mesas con tokens de demostración fijos y existencias de algunos artículos en ambos negocios.
3. Configuración en `.env.example`, `compose.yaml` y el trabajo `recorridos`: `SECRETO_DE_SEGUIMIENTO` local, `PEDIDOS_POR_MINUTO_POR_MESA` y `NEXT_PUBLIC_API_URL`.
4. Reversión en el Sprint 2: revertir el commit y recrear la base local con `esquema:aplicar` y `semilla`.
