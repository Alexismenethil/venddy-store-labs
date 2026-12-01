# Design

## Context

Con el avance 7 el recorrido de carta, pedido, cocina y caja está completo, pero el catálogo y el stock solo cambian con la semilla. La arquitectura ya reparte el trabajo:
- **Catálogo y carta** es dueño de categorías, productos, variantes, precios, fotos y temas (`02-arquitectura-software/arquitectura-inicial.md`).
- **Inventario** es dueño de existencias y movimientos.
- **C4 nivel 3:** Catálogo guarda y publica las fotos en «Fotos y archivos» por HTTPS.
- **RC08 y DA07:** las fotos van a un almacenamiento de objetos, con R2 como objetivo; PostgreSQL guarda solo su dirección.
- **ADR-003:** la carta vive 20 s en la caché de cada instancia y se invalida por negocio; PostgreSQL confirma precio y stock.

Lo que se reutiliza:
- la unidad de trabajo con `enNegocio` y RLS forzado;
- `exigirPermiso` con `configurar-catalogo-y-personal` y `ajustar-stock`, que la matriz reserva al administrador;
- `CartaEnCache.invalidar`, que ya descarta las lecturas en curso;
- el motor de temas y la vista previa del avance 1;
- la clave de idempotencia con huella de los avances 4 y 7;
- la reserva con `UPDATE` protegido y los movimientos con origen y autor del avance 7;
- los permisos de `venddy_app`, que ya incluyen escribir y eliminar en las tablas del catálogo.

Lo que falta:
- rutas de escritura del catálogo;
- una carta que mire el stock;
- movimientos que no vengan de una reserva;
- un camino para las fotos.

## Goals / Non-Goals

**Goals:**
- Que el administrador cambie precio, foto o disponibilidad y la carta lo muestre en la siguiente consulta.
- Que ningún cambio pise el de otro administrador ni rompa los carritos abiertos.
- Que cada unidad de stock se explique con un movimiento con autor, sin bajar nunca de cero.
- Fotos livianas, derechas y sin metadatos, listas para pasar a R2.
- Pantallas de Carta y Stock al nivel visual de la carta pública.

**Non-Goals:**
- R2, CDN y respaldo privado de fotos (Sprint 3).
- Recetas, proveedores, compras, stock mínimo y alertas.
- Promociones, etiquetas y orden de sabores y toppings.
- Datos del negocio y planes (RF-11) y reportes (RF-10).

## Decisions

### 1. Administración en Catálogo, stock en Inventario y sin ciclos

| Módulo y capa | Piezas |
|---|---|
| `catalogo/dominio` | `validarProducto` (1 a 8 tamaños con nombres distintos, precios de 0 a 999 999 céntimos y sabores si algún tamaño los admite), `validarOrden(actuales, nuevos)`, los formatos de foto (`producto` 1200 × 1500 recortada, `sabor` 480 × 480 recortada y `fondo` hasta 1600 por lado) y la disponibilidad por stock en `armarCarta` |
| `catalogo/aplicacion` | `ConsultarCatalogo`, `AdministrarSecciones`, `AdministrarProductos`, `AdministrarOpciones`, `GuardarFoto` y `GuardarTema`; puertos `RepositorioDelCatalogo`, `ProcesadorDeFotos` y `AlmacenDeFotos` |
| `catalogo/infraestructura` | repositorios Prisma separados por entidad, `procesador-de-fotos.sharp.ts` y `almacen-de-fotos.disco.ts` |
| `catalogo/presentacion` | `secciones.rutas.ts`, `productos.rutas.ts`, `opciones.rutas.ts`, `fotos.rutas.ts` y `tema.rutas.ts`, con `exigirPermiso('configurar-catalogo-y-personal')` |
| `inventario/dominio` | `TipoDeAjuste` y `deltaDelAjuste(tipo, cantidad, actual)`: conteo da `cantidad − actual`, entrada `+cantidad` y merma `−cantidad`, que falla si supera lo actual |
| `inventario/aplicacion` | `ControlarExistencias` (listar, activar y desactivar), `AjustarExistencia` y `ConsultarMovimientos`; contrato público `ConsultaDeExistencias` |
| `inventario/infraestructura` | repositorios Prisma de existencias y movimientos |
| `inventario/presentacion` | `inventario.rutas.ts` con `exigirPermiso('ajustar-stock')` |

Cada archivo respeta el límite de 300 líneas de la revisión de arquitectura.

Las dependencias entre módulos:
- **Catálogo → Inventario:** Catálogo usa `ConsultaDeExistencias.activas(tx)` para la carta, el catálogo administrado y los borrados protegidos.
- **Inventario no importa Catálogo:** `app.ts` crea Inventario primero y le pasa una función que invalida la carta del negocio después de cada ajuste o cambio de control.
- **Pedidos → Catálogo e Inventario:** sin cambios. Caja → Pedidos, también.

Alternativas descartadas:
- **Inventario importa Catálogo para invalidar la carta:** formaría un ciclo con la lectura del stock.
- **La carta lee `existencias` directamente:** Catálogo dependería de tablas de otro módulo (ADR-007).
- **Un bus de eventos en memoria:** con una sola instancia (RC05), una función inyectada basta.

### 2. Escritura del catálogo con versión e ids estables

- **Transacción e invalidación:** cada comando corre en una transacción con RLS e invalida la carta del negocio después de confirmar. Invalidar antes permitiría que una lectura simultánea guardara el catálogo viejo por 20 s.
- **Altas:** un elemento nuevo toma `max(orden) + 1` dentro de su sección o lista.
- **Orden:** `PUT .../orden` recibe la lista completa; si no coincide con los ids actuales, responde 422 `orden-no-valido`. Así no queda un orden a medias.
- **`PUT` de producto:**
  - `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2`; sin filas, una lectura distingue 404 de 409 `producto-cambiado`;
  - los tamaños con id se actualizan, los nuevos se insertan y los omitidos se eliminan, así que los carritos que guardan el id de un tamaño vigente siguen sirviendo;
  - las asignaciones de sabores y toppings se reemplazan;
  - cambiar de sección lleva el producto al final de la nueva.
- **Rutas sin versión:** `PATCH` de visibilidad o disponibilidad y las fotos no cambian la versión. Un toque rápido no invalida el editor abierto en otra pantalla, y el `PUT` no las incluye, así que tampoco las pisa.
- **Borrados protegidos:**
  - una sección, solo vacía;
  - un producto, solo si `ConsultaDeExistencias` no tiene su existencia (la clave foránea diferida es el respaldo y su error se traduce a 409);
  - un sabor o un topping, solo sin asignaciones ni existencia.
  - Las líneas de pedido guardan nombre, precio y foto, así que la historia no depende del producto.
- **Dos niveles de validación:** OpenAPI rechaza tipos y largos con 400 `solicitud-invalida`; el dominio rechaza reglas del negocio con 422.

Alternativas descartadas:
- **`PATCH` por campo para todo:** el editor guarda un documento completo, y los tamaños anidados piden reemplazo con ids.
- **Bloqueo pesimista del producto mientras se edita:** un editor abandonado bloquearía a los demás. La versión rechaza solo al que llega tarde.
- **Borrado lógico de productos:** ocultar ya cubre el producto con historia, y un producto sin historia puede eliminarse.

### 3. Fotos: recorte en el navegador, normalización en el servidor y un puerto de almacenamiento

1. **El navegador recorta** con el encuadre de la carta y sube solo el recorte: WebP, o JPEG si `canvas.toBlob` no genera WebP, de unos 200 KB. Así la foto no sale cortada en la carta y la subida no tarda en la red del local.
2. **La API vuelve a validar.** `express.raw` acepta `image/jpeg`, `image/png` e `image/webp` hasta 8 MB, solo en las rutas de foto; el resto de la API sigue con `express.json` de 100 KB. Más de 8 MB responde 413 `foto-demasiado-grande`.
3. **`sharp`:**
   - con `limitInputPixels: 40_000_000`, lee los metadatos antes de decodificar y rechaza otros formatos con 422 `foto-no-valida`;
   - después aplica `.rotate()` por la orientación, `.resize` con `fit: 'cover'`, o `'inside'` para el fondo, y `.webp({ quality: 80 })`;
   - `sharp` no copia los metadatos, así que la ubicación GPS no se publica;
   - para cuidar los 512 MB del perfil de EQ04: `sharp.cache(false)`, `sharp.concurrency(1)` y como máximo dos fotos procesándose a la vez.
4. **El almacenamiento guarda** con la clave `negocios/{negocioId}/{tipo}/{uuidv7}.webp` y devuelve `URL_PUBLICA_DE_FOTOS/{clave}`. Después, la transacción guarda esa dirección en el producto, el sabor o el tema, y se invalida la carta. Si la transacción falla, queda un archivo huérfano inofensivo.
5. **Adaptador en disco (Sprint 2):**
   - escribe en un temporal y lo renombra;
   - la API sirve `/fotos` con `express.static` (`index: false`, `dotfiles: 'deny'`, `redirect: false`, `immutable` y un año de `max-age`);
   - agrega `Cross-Origin-Resource-Policy: cross-origin`, porque Helmet pone `same-origin` y el editor muestra la foto desde otro origen;
   - `/fotos/` queda fuera del límite por minuto, como `/salud/`;
   - `send` normaliza la ruta y rechaza `..`.
6. **Adaptador R2 (Sprint 3):** `PutObject` con `ContentType` y `Cache-Control: immutable`, dominio público en Cloudflare, credenciales solo en el proveedor y respaldo en un depósito privado (RC08).
7. **La web** admite la dirección de las fotos en `images.remotePatterns`, leída de `URL_PUBLICA_DE_FOTOS`. Las fotos de demostración de `/demo/productos/` siguen igual.

Alternativas descartadas:
- **`multer` con `multipart/form-data`:** para un archivo por solicitud, el cuerpo binario es más simple y no agrega dependencias.
- **URL firmada directa a R2:** el servidor no validaría el formato ni quitaría los metadatos, y no se puede probar en local.
- **Bytes en PostgreSQL:** inflaría la base y los respaldos, y RC08 pide un almacenamiento de objetos.
- **Cloudinary:** otro proveedor fuera de la pila decidida; R2 es el objetivo documentado.

### 4. Apariencia guardada con el mismo motor

- **`GuardarTema`:** valida con `resolverTema`, igual que la vista previa, y guarda `temas_de_carta` con `upsert`. Responde con el tema resuelto y sus ajustes, e invalida la carta.
- **Estilo `foto`:** exige `foto_de_fondo`, o responde 422 `foto-de-fondo-requerida`.
- **Foto de fondo:** `PUT .../tema/foto-de-fondo` la guarda; `DELETE` la quita y, si el estilo era `foto`, lo devuelve al de por defecto (`liso`).
- **Web:** el personalizador pasa de `app/guia-visual/` a `componentes/tema/`, la guía visual lo importa desde ahí y la vista Carta le suma «Guardar».

### 5. Stock: existencia activa, ajustes bajo bloqueo de fila e idempotencia en el movimiento

- **Activar:**
  - `INSERT … ON CONFLICT (negocio_id, producto_id | topping_id) DO UPDATE SET activa = true, cantidad = EXCLUDED.cantidad WHERE NOT existencias.activa RETURNING old.cantidad, new.cantidad`, con el `RETURNING` de PostgreSQL 18;
  - sin fila devuelta, el artículo ya está controlado: 409 `stock-ya-controlado`;
  - el movimiento `conteo` guarda `new − old`, o la cantidad inicial si la existencia es nueva;
  - la clave foránea del artículo se comprueba en ese momento (`SET CONSTRAINTS … IMMEDIATE`), y un id ajeno responde 404 `producto-no-encontrado` u `opcion-no-encontrada`.
- **Desactivar:** `activa = false`. La reserva y la devolución pasan a considerar solo existencias activas, y el historial se conserva.
- **Ajustar (`AjustarExistencia`):**
  1. `SELECT … FROM existencias WHERE id = $1 AND activa FOR UPDATE`; si no está, 404 `existencia-no-encontrada`.
  2. Buscar el movimiento con esa `clave`: con la misma huella responde 200 con él; con otra, 409 `clave-de-idempotencia-reutilizada`.
  3. Calcular el delta en el dominio; una merma mayor que lo actual responde 422 `stock-insuficiente`.
  4. `UPDATE existencias SET cantidad = cantidad + delta` e insertar el movimiento con tipo, nota, autor, clave y huella. La huella es SHA-256 de existencia, tipo, cantidad y nota.
  5. Confirmar e invalidar la carta.
- **Concurrencia:** la reserva de un pedido actualiza la misma fila con `cantidad >= n`. En READ COMMITTED, PostgreSQL vuelve a evaluar esa condición después de esperar el bloqueo del ajuste, así que ninguna operación deja la existencia bajo cero. El `CHECK (cantidad >= 0)` del avance 4 es el último respaldo. Dos envíos con la misma clave se ordenan en el mismo bloqueo, y el segundo encuentra el movimiento del primero.
- **Datos del historial guardados al escribir:**
  - el movimiento guarda `pedido_numero` en reservas y devoluciones, y `autor` con el nombre de quien ajusta o retira, como `cobros.cajero`;
  - así el historial no lee tablas de Pedidos ni de Administración;
  - la reserva y la devolución reciben esos datos de quien las llama;
  - el cambio de esquema completa los movimientos existentes.
- **Paginación:** los ids de los movimientos son `uuidv7()`, ordenados por tiempo. `?antes={id}` pide los 50 anteriores con `WHERE id < $antes ORDER BY id DESC LIMIT 50`.
- **Carta:** un producto es no disponible si su existencia activa está en cero o si incluye un topping con existencia activa en cero; un topping adicional en cero queda no disponible dentro del producto. Así la carta muestra no disponible justo lo que la reserva rechazaría.

Alternativas descartadas:
- **Tabla `claves_de_ajuste` con vigencia de 24 h:** el movimiento ya es el registro permanente, y una tabla aparte no agrega garantías.
- **Ajustes absolutos con la cantidad vista y 409 si cambió:** en pleno servicio los pedidos cambian el stock a cada rato, y el administrador chocaría con ellos. El conteo ya fija la cantidad bajo bloqueo.
- **Guardar el saldo en cada movimiento:** exigiría tocar la reserva del avance 4 para devolverlo. El historial muestra el delta y la cantidad actual.
- **Recalcular la carta al agotarse una existencia por un pedido:** con TTL de 20 s se cumple RF-02, y PostgreSQL confirma el stock en cada pedido (RC07).

### 6. Caché y tiempo de RF-02

- En la misma instancia, el cambio se ve en la siguiente consulta, porque se invalida después de confirmar.
- En otra instancia, se ve cuando vence su entrada, en 20 s o menos. Esto cumple RF-02 aunque se agreguen instancias.
- El `ETag` de la carta cambia con su contenido, así que el navegador revalida sin descargar de más.
- El catálogo administrado y el stock no usan caché: el administrador siempre ve lo persistido (RC07).

### 7. Contrato OpenAPI

Las rutas cuelgan de `/api/v1/negocios/{subdominio}` y usan `sesionDePersonal`. Todas las de `/catalogo` exigen `configurar-catalogo-y-personal`, y las de `/inventario`, `ajustar-stock`.

| Método y ruta | Respuestas específicas |
|---|---|
| `GET /catalogo` | 200 |
| `POST /catalogo/secciones` | 201, 400 |
| `PATCH /catalogo/secciones/{id}` y `DELETE` | 200 o 204, 404, 409 |
| `PUT /catalogo/secciones/orden` | 200, 422 |
| `PUT /catalogo/secciones/{id}/productos/orden` | 200, 404, 422 |
| `POST /catalogo/productos` | 201, 400, 404, 422 |
| `PUT /catalogo/productos/{id}` | 200, 400, 404, 409, 422 |
| `PATCH /catalogo/productos/{id}` y `DELETE` | 200 o 204, 404, 409 |
| `PUT /catalogo/productos/{id}/foto` y `DELETE` | 200 o 204, 404, 413, 422 |
| `POST /catalogo/sabores`, `PATCH /{id}` y `DELETE /{id}` | 201, 200 o 204, 404, 409 |
| `PUT /catalogo/sabores/{id}/foto` y `DELETE` | 200 o 204, 404, 413, 422 |
| `POST /catalogo/toppings`, `PATCH /{id}` y `DELETE /{id}` | 201, 200 o 204, 404, 409 |
| `PUT /catalogo/tema` | 200, 400, 422 |
| `PUT /catalogo/tema/foto-de-fondo` y `DELETE` | 200 o 204, 413, 422 |
| `GET /inventario` | 200 |
| `POST /inventario` | 201, 404, 409 |
| `DELETE /inventario/{id}` | 204, 404 |
| `POST /inventario/{id}/ajustes` | 200, 201, 400, 404, 409, 422 |
| `GET /inventario/{id}/movimientos` | 200, 404 |

Son 28 operaciones; todas suman 401 y 403. `/fotos/{clave}` queda fuera del contrato JSON: es un archivo estático que en producción servirá R2.

- **Esquemas:** `CatalogoAdministrado`, `SeccionAdministrada`, `ProductoAdministrado`, `ProductoEditable`, `TamanoEditable`, `CambioDeProducto`, `Orden`, `Sabor`, `Topping`, `FotoGuardada`, `PreferenciasGuardadas`, `ExistenciaControlada`, `ActivacionDeStock`, `AjusteDeExistencia` y `MovimientoDeExistencia`.
- **Problemas nuevos:**
  - 404: `seccion-no-encontrada`, `producto-no-encontrado`, `opcion-no-encontrada` y `existencia-no-encontrada`;
  - 409: `seccion-con-productos`, `producto-con-movimientos`, `opcion-en-uso`, `producto-cambiado` y `stock-ya-controlado`;
  - 413: `foto-demasiado-grande`;
  - 422: `orden-no-valido`, `tamanos-no-validos`, `sabores-requeridos`, `foto-no-valida`, `foto-de-fondo-requerida` y `stock-insuficiente`.
- **Problemas reutilizados:** `solicitud-invalida`, `clave-de-idempotencia-reutilizada`, `permiso-denegado` y `sesion-no-valida`.

### 8. Esquema e índices

- **Cambio de esquema `catalogo_e_inventario`:**
  - `productos.version` con `CHECK (version > 0)`;
  - `existencias.activa`, con valor por defecto verdadero;
  - en `movimientos_de_existencia`: `reserva_id` opcional y las columnas `nota`, `clave`, `huella`, `pedido_numero` y `autor`.
- **`CHECK` de los movimientos por tipo:**

  | Tipo | Cantidad | Reserva | Autor | Clave y huella |
  |---|---|---|---|---|
  | `reserva` | negativa | sí | no | no; con `pedido_numero` |
  | `devolucion` | positiva | sí | sí, con origen | no; con `pedido_numero` |
  | `conteo` | cualquiera | no | sí | opcionales y juntas |
  | `entrada` | positiva | no | sí | sí |
  | `merma` | negativa | no | sí | sí |

- **Índices:** único `(negocio_id, clave) WHERE clave IS NOT NULL`, y `(negocio_id, existencia_id, id DESC)`, que reemplaza a `(negocio_id, existencia_id)` para el historial.
- **Datos existentes:** el cambio completa `pedido_numero` y `autor` con un `UPDATE … FROM` sobre reservas, pedidos, retiros y personal, antes de agregar el `CHECK`.
- **Permisos:** `venddy_app` conserva lo que tiene. Ya escribe y elimina en el catálogo, y en existencias y movimientos solo inserta y actualiza.
- **Orden de los bloqueos:** existencia, después producto o tema. La reserva del pedido no bloquea el catálogo, así que no hay esperas cruzadas.

### 9. Pantallas según la guía visual

Carta y Stock usan los tokens, las hojas y los rótulos de la carta y la caja.

| Pieza | Diseño |
|---|---|
| Marco de Carta | Pestañas Productos, Sabores, Toppings y Apariencia. Desde `lg`, la lista va a la izquierda y el editor a la derecha; en pantallas angostas, el editor se abre en una hoja. |
| Lista de productos | Secciones con su nombre en `font-display`, «Oculta» y botones subir y bajar. Cada fila lleva miniatura de 72 px, nombre, «desde S/ 16.00», pastillas Oculto, No disponible y «Stock 12», el interruptor Disponible y un menú con Ocultar, Subir, Bajar y Eliminar. Al final, «Nueva sección». |
| Editor | Foto, nombre, descripción con contador de 280, sección, tamaños (nombre, precio en soles, sabores máximos y disponible; hasta 8), sabores en chips, toppings con casilla e «Incluido», y «Controlar stock» con la cantidad inicial. Pie fijo con «Guardar». Los errores van junto a su campo. |
| Recortador | Marco 4:5 (1:1 en sabores) con arrastre, pellizco y zoom; «Tomar foto» con la cámara trasera y «Elegir de la galería»; «Subiendo…» mientras viaja. |
| Sabores y toppings | Lista con foto (sabores), nombre, precio (toppings) e interruptor Disponible, con edición en línea. Eliminar pide confirmación y explica `opcion-en-uso`: «Quita Lúcuma de sus productos antes de eliminarlo». |
| Apariencia | Personalizador con la muestra de la carta en vivo, foto de fondo cuando el estilo es `foto` y «Guardar apariencia». |
| Stock | Resumen «2 controlados · 1 agotado», filtro Todos o Agotados, y filas con foto, nombre, tipo y cantidad grande tabular, con botones −1 y +1 de 44 px. |
| Hoja de ajuste | Segmentos «Conté», «Llegó» y «Merma», cantidad, nota de 140 y vista previa «Quedarán 9 (−3)». Al confirmar, muestra el problema de la API sin cerrarse. |
| Historial | Cada fila lleva tipo, cantidad con signo y color, nota, autor, hora y «Pedido N.º 7». Al final, «Ver más». |
| Estados | Vacío («Nada que controlar. Actívalo desde el producto, en Carta»), esqueletos al cargar y relectura de Stock cada 25 s. |

Piezas:
- `src/componentes/catalogo/`: `catalogo-del-negocio`, `lista-de-productos`, `editor-de-producto`, `tamanos-del-producto`, `recortador-de-foto`, `opciones-del-negocio`, `apariencia-de-la-carta` y `use-catalogo.ts`;
- `src/componentes/inventario/`: `inventario-del-negocio`, `hoja-de-ajuste`, `historial-de-movimientos` y `use-inventario.ts`;
- `src/lib/api-de-catalogo.ts` y `src/lib/api-de-inventario.ts`, con montos de `src/lib/montos.ts`.

### 10. Pruebas

| Nivel | Pruebas |
|---|---|
| Dominio | `validarProducto`, `validarOrden`, `deltaDelAjuste`, la huella del ajuste y la disponibilidad por stock en `armarCarta` |
| Integración con PostgreSQL y `sharp` | catálogo, versión, invalidación, RLS de cada ruta, permisos, fotos generadas en la prueba (JPEG con orientación y GPS, PDF, PNG de 20 000 px y 9 MB), rutas servidas y recorrido de directorios, activación, ajustes, idempotencia, historial, carta con stock y «Mermas y pedidos simultáneos» en tres ejecuciones seguidas |
| Web con Jest | lista, editor, recortador con lienzo simulado, opciones, apariencia, Stock, ajuste, historial y panel |
| Playwright | «Producto agotado desde la web» y «Conteo desde la web» |

- **Fotos en las pruebas:** van a un directorio temporal por ejecución.
- **Recorridos:** usan Café Alameda. El de Carta crea su producto por la API y lo elimina al terminar. El de Stock deja el Shot de espresso en 100 al terminar.
- Los nombres de los escenarios son los de las pruebas.

## Risks / Trade-offs

- **Disco local:** no sirve en Render, cuyo disco es efímero. R2 entra en el Sprint 3 con el mismo puerto; las fotos subidas en local no se migran.
- **Archivos huérfanos y fotos anteriores:** ocupan espacio. Limpiarlos queda para después, cuando se sepa qué fotos siguen en pedidos vigentes.
- **`sharp` es nativo:** la imagen de Docker instala la variante de su plataforma con `npm ci`. La concurrencia limitada protege la memoria a cambio de encolar subidas simultáneas.
- **Agotado por un pedido:** puede tardar hasta 20 s en verse en la carta. La reserva igual lo rechaza.
- **La versión solo protege el `PUT`:** los toques de disponibilidad son el último que gana, a propósito.
- **Solo el administrador marca agotado:** así lo dice la matriz. Si la cocina necesita hacerlo, se cambia la matriz con su escenario.

## Migration Plan

1. **Cambio de esquema `catalogo_e_inventario`:** columnas, `CHECK` reescrito, índices y relleno de `pedido_numero` y `autor`, todo en una transacción. Se ensaya sobre una copia de la base del avance 7.
2. **Semilla:** sin cambios de datos. Las existencias sembradas quedan activas, y los recorridos de Carta y Stock entran con Ana.
3. **Dependencias y variables:**
   - `sharp`, con versión exacta;
   - `DIRECTORIO_DE_FOTOS`, por defecto `fotos-locales`, ignorado por git;
   - `URL_PUBLICA_DE_FOTOS`, por defecto `http://localhost:4000/fotos`;
   - el volumen `venddy_fotos` en `compose.yaml` y las dos variables en `.env.example`.
4. **Reversión:** el código puede volver al avance 7. Las columnas nuevas quedan sin uso y los movimientos de ajuste se conservan.
