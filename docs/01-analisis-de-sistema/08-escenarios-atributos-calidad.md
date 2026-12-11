# Escenarios de atributos de calidad

Criterios de aceptación; no resultados de una aceptación integral ejecutada.

| Escenario | Fuente | Estímulo | Artefacto | Entorno | Respuesta | Medida propuesta |
|---|---|---|---|---|---|---|
| EQ01 / AC01 | Usuario del negocio A | Solicita un recurso de B | API, datos y eventos | Dos empresas y roles distintos | Rechaza acceso sin cambios | 0 accesos cruzados; 100 % de tablas de negocio con RLS forzado. |
| EQ02 / AC02 | Sesión revocada | Repite una operación protegida | Autorización REST y eventos | Sesión revocada y permisos retirados | Rechaza la operación | 100 % de la [matriz](01-actores.md#permisos-por-actor) correcta; 0 operaciones aceptadas tras revocar. |
| EQ03 / AC03 | Comensal | Reenvía misma clave/contenido | Pedido e inventario | Respuesta perdida tras confirmar | Devuelve pedido anterior | 0 duplicados en 1 000 reintentos; 0 stock negativo; 0 cambios parciales. |
| EQ04 / AC04 | Comensales y personal | Generan la carga pico | Web, API y PostgreSQL | Perfil de carga con 0,5 CPU y 512 MB | Conserva integridad y responde | p95: carta ≤ 500 ms, confirmar ≤ 1 s, llegada a cocina ≤ 2 s, reporte ≤ 3 s; errores < 1 %; LCP móvil ≤ 2,5 s. |
| EQ05 / AC05 | Equipo | Sustituye un adaptador | Contratos y casos de uso | Misma responsabilidad y contrato | Conserva reglas de negocio | 0 dependencias prohibidas; 0 archivos del núcleo tocados; ningún archivo de más de 300 líneas; 0 rutas con acceso a la base. |
| EQ06 / AC06 | Equipo de despliegue | Prueba frontend en runtime objetivo | Web, SSR, sesión e imágenes | Entorno de preproducción | Preserva recorrido y reversión | 100 % de casos de subdominio, sesión, identidad, imágenes y eventos aprobados. |
| EQ07 / AC07 | API / red | Se interrumpe y reconecta | API y clientes operativos | Una instancia, pedidos persistidos | Recupera el estado por REST | ≥ 99,5 % mensual; recuperación ≤ 5 min; pedidos y cobros iguales a la base. |
| EQ08 / AC08 | Operación | Restaura una copia válida | DB de recuperación y archivos | Entorno separado sin tráfico comercial | Recrea datos, roles, RLS y referencias | RPO ≤ 24 h; RTO ≤ 2 h; 100 % de verificaciones. |
| EQ09 / AC09 | Falla controlada | Provoca error y respaldo fallido | Logs, monitoreo y alertas | Entorno de ensayo | Relaciona incidente sin secretos | 100 % de errores rastreables por requestId; 0 secretos en logs; alerta ≤ 5 min. |
| EQ10 / AC10 | Release | Falla una comprobación o un cambio de esquema | CI/CD y esquema | Credenciales separadas | Bloquea release fallido y conserva controles | 0 publicaciones con una comprobación fallida; 0 políticas RLS perdidas. |
| EQ11 / AC04 | Más negocios | Aumenta la carga por escalones | API y PostgreSQL | Mismos datos con 0,5 CPU y 512 MB; luego más recursos | Mantiene los límites de EQ04 | 2 veces el pico; memoria < 512 MB; se reporta la ganancia al subir recursos. |
| EQ12 / AC07 | Red / socket | Se pierde un aviso de pedido | Eventos y pantalla de cocina | Pedido confirmado y pantalla conectada | Relee la comanda por REST | Comanda visible en ≤ 30 s. |
| EQ13 / AC11 | Comensal sin ayuda | Busca un plato y confirma | Carta QR en móvil | Cinco personas con la misma tarea | Completa el pedido | ≥ 90 % sin ayuda; mediana ≤ 2 min; SUS ≥ 68; accesibilidad ≥ 90 en Lighthouse. |

## Cómo se mide

| Escenario | Verificación | Estado |
|---|---|---|
| EQ01 | Pruebas con dos negocios y rol restringido; consulta al catálogo de PostgreSQL. | Medido en carta, pedidos, cocina, caja, catálogo, stock y plataforma. RLS forzado en todas las tablas de negocio. |
| EQ02 | Pruebas por rol y operación; Newman contra la API en marcha. | Medido en ingreso, personal, mesas, cocina, caja, catálogo, stock y plataforma. |
| EQ03 | Reintentos concurrentes y comprobaciones SQL. | Medido en pedidos, cobros y ajustes de stock, y bajo carga con la comprobación de integridad. |
| EQ04 | k6 por escalones con un umbral por operación; k6 del reporte de 30 días; Lighthouse móvil. | Medidos carta, confirmación, llegada a cocina, errores y memoria por escalones, el reporte de 30 días y el LCP en cada avance. |
| EQ05 | Prueba de dependencias, de capas y de tamaño de archivos en cada ejecución. | Medido en cada cambio del CI. |
| EQ06 | Mismas pruebas en el entorno objetivo antes de publicar. | Sprint 3. La colección de Newman ya acepta la URL pública. |
| EQ07 | Monitor externo cada 5 min; simulacro de caída. | Sprint 3, con la URL pública. |
| EQ08 | Simulacro de restauración cronometrado. | Sprint 3, con la base gestionada. |
| EQ09 | Fallas provocadas y revisión de logs. | Parcial: `idSolicitud` en cada respuesta y bitácora sin secretos. La alerta, en el Sprint 3. |
| EQ10 | CI y comparación del esquema antes y después. | Medido: la imagen depende de todas las comprobaciones y RLS se revisa después de cada cambio de esquema. |
| EQ11 | k6 por escalones hasta romper los límites de EQ04. | Medido hasta 2 000 usuarios con 0,5 CPU y con 1 CPU. |
| EQ12 | Bloquear el canal y cronometrar la relectura. | Medido en Café Alameda. |
| EQ13 | Tarea observada y Lighthouse; cinco personas hallan problemas, no dan una estadística. | Lighthouse en cada avance. La guía de la prueba con personas está en [09-prueba-observada.md](09-prueba-observada.md) y falta realizarla. |

## Perfil de carga

Supuesto: 20 negocios de 15 mesas al 80 %, 2 teléfonos por mesa, 2 pedidos por mesa cada hora, la mitad de comensales siguiendo su pedido y relectura de respaldo cada 25 s. Pico estimado: carta 16/s, seguimiento 10/s, cocina y caja 2/s, 8 pedidos/min y 24 cambios de estado/min; unas 30 peticiones/s. El ensayo usa el doble.

## Mediciones registradas

Demo Angular en memoria, Node 22, base `714655f`, 31/10/2026. No mide PostgreSQL, Socket.IO ni carga.

| Escenario | Medición | Resultado |
|---|---|---|
| Demo | `npm test` y `npm run build` | 21 de 21 pruebas; build aprobado. |
| EQ03 | 1 000 reintentos concurrentes con la misma clave | 1 pedido y 1 reserva. |
| EQ03 | Última unidad y línea sin stock | 0 stock negativo; 0 cambios parciales. |
| EQ05 | Imports del núcleo | 0 externos; 6 de 6 imports prohibidos detectados. |
| EQ05 | Cambiar `NotificadorConsola` por `NotificadorTiempoReal` | 1 archivo (`app.config.ts`); 0 del núcleo; build aprobado. |
| EQ05 | Archivo más grande | 207 líneas; el demo no tiene rutas. |

Medición del 28/11/2026 con la API Express, PostgreSQL 18.7 en Docker y Node 26.13.1. El ensayo se hizo antes de registrar el código y la semilla del commit `bad9005`. El entorno usó `compose.yaml` y `backend/tests/carga/compose.ensayo.yaml`, con un volumen nuevo, la API a 0,5 CPU y 512 MB y `LIMITE_POR_MINUTO=2400`. k6 2.4.0 corrió en el anfitrión con `backend/tests/carga/carta.k6.js`, después de una consulta de calentamiento por negocio.

| Escenario | Medición | Resultado |
|---|---|---|
| EQ01 | Catálogo de PostgreSQL: tablas con `negocio_id` | 8 de 8 con RLS habilitado y forzado y una política. |
| EQ01 | Rol de aplicación sin contexto y con el contexto de otro negocio | 0 filas visibles; el cambio cruzado afecta 0 filas; la creación cruzada se rechaza. |
| EQ04 | Carta con caché de 20 s: 32 consultas/s durante 2 min (3841 consultas) | p95 11,48 ms; máximo 68 ms; 0 % de errores; 0 iteraciones descartadas; memoria máxima 86,5 MiB. |
| EQ04 | Carta sin caché (`CARTA_TTL_MS=0`) en el mismo entorno | p95 12,81 ms; máximo 157 ms; 0 % de errores; 0 iteraciones descartadas; memoria máxima 88,1 MiB; CPU media 18,2 % frente a 14,1 % con caché. |
| EQ04 | Plan de la lectura de productos con `EXPLAIN (ANALYZE, BUFFERS)` y el rol de aplicación | Recorre `productos_negocio_id_seccion_id_orden_idx`; RLS queda como filtro de una sola vez y solo se ordena por `id` dentro de cada orden; 0,107 ms y 11 búferes en memoria. |
| EQ04 | Primera consulta tras crear el contenedor | 0,58 s. Sin calentamiento y con 20 usuarios virtuales preasignados, k6 descartó 4 iteraciones. |

Medición móvil del 28/11/2026 con la compilación de producción de Next.js 16.4.6, API Express, Node.js 26.13.1 y PostgreSQL 18.7 en Docker sobre macOS 27.2 (ARM64). Código probado en `2e752a0` y configuración del ensayo en `8aa47fe`. Lighthouse 13.6.0 usó Chromium 159 instalado por Playwright, emulación móvil y limitación aplicada de red y CPU (4×). Se ejecutaron tres corridas por carta después de los recorridos del navegador y se comparó la mediana con los umbrales versionados.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2600 / 2086 / 2080 | 2086 ms | 100/100 |
| Café Alameda | 1822 / 1775 / 1805 | 1805 ms | 100/100 |

En el ensayo diagnóstico con la simulación de Lighthouse y Chrome 158, las medianas de LCP fueron 3062 ms para Dulce Portal y 2908 ms para Café Alameda. Los ensayos de integración continua usan la limitación aplicada durante la navegación para medir la presentación de la carta en el navegador.

### Avance 4 · Pedido por QR

Verificación móvil del 28/11/2026 con la compilación de producción de Next.js 16.4.6, Node.js 26.13.1 y PostgreSQL 18.7. Lighthouse 13.6.0 y Chromium 159 aplicaron la misma limitación móvil de red y CPU que en el avance 3. Se ejecutaron tres corridas por carta. La revisión local parte del commit `70ee030` y su huella SHA-256 empieza en `b5795323eead3161`.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2191 / 2117 / 2140 | 2140 ms | 100/100 |
| Café Alameda | 2043 / 1975 / 1635 | 1975 ms | 100/100 |

Ensayo del 28/11/2026 con k6 2.4.0 en macOS ARM64. La API de la misma revisión se compiló en Docker con Node.js 26.13.1 y corrió con 0,5 CPU y 512 MiB, usando PostgreSQL 18.7 con la semilla en una base de pruebas nueva. Imagen `a314ce126f38`. Para alcanzar el perfil se usaron 4000 solicitudes por mesa y 12 000 por IP por minuto, con nivel de bitácora `warn`. El ensayo aplicó 16 confirmaciones por minuto y 20 seguimientos por segundo durante dos minutos, seguidos por la ráfaga de reintentos.

| Escenario | Medición | Resultado |
|---|---|---|
| EQ03 | 1000 solicitudes con la misma clave en la ráfaga | Un pedido, una reserva, un movimiento de −1, cero claves pendientes y cero existencias negativas. |
| EQ03 | Dos mesas disputan la última unidad en tres ejecuciones consecutivas | Cada ejecución obtuvo un 201 y un 422 por stock insuficiente. La existencia quedó en cero. |
| EQ04 | Confirmación de 33 pedidos y 2400 consultas de seguimiento | p95 de confirmar de 34,71 ms frente al límite de 1000 ms. Cero errores y cero iteraciones descartadas. |


### Avance 5 · Acceso del personal

Verificación del 29/11/2026 en el commit `7a001a8`, con Node.js 26.13.1, Jest y PostgreSQL 18.7 en Docker sobre macOS ARM64. La API de las pruebas aplicó los cambios de esquema en una base local y consultó el rol y la sesión mediante el rol de aplicación.

| Escenario | Medición | Resultado |
|---|---|---|
| EQ02 | Tres roles por seis operaciones del análisis | 18 de 18 decisiones coinciden con la matriz. |
| EQ02 | Rutas protegidas de personal y mesas | Administración autorizada. Caja recibió 403 en mesas. El cambio de rol se aplicó a la siguiente solicitud. |
| EQ02 | Cien consultas concurrentes después de confirmar la revocación | 100 respuestas 401 y cero operaciones aceptadas con el token revocado. |
| EQ02 | Dos administradoras cambian el rol de la otra al mismo tiempo | En tres ejecuciones consecutivas hubo un 200, un 409 y una administradora activa. |

En Chromium se comprobó que la vista de impresión muestra solo la tarjeta de la mesa. La imagen del QR impreso se decodificó y coincidió con el enlace que abrió la mesa en la carta pública.

La compilación de producción de la misma revisión se midió con Lighthouse 13.6.0 y Chromium 159. Se aplicó la limitación de red y CPU en el navegador con emulación móvil y se compararon las medianas de tres corridas por carta contra los límites versionados.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2107 / 2111 / 2111 | 2111 ms | 100/100 |
| Café Alameda | 1966 / 1985 / 1954 | 1966 ms | 100/100 |

### Avance 6 · Cocina

Medición del 29/11/2026 con Node.js 26.13.1, PostgreSQL 18.7 en Docker y Chromium 159 sobre macOS ARM64. Se usó la compilación de producción de la API y la web. La base de la revisión local es `c82407a` y la huella SHA-256 del backend y frontend verificados empieza en `6b60016c7de72477`. Playwright bloqueó WebSocket y el sondeo de Socket.IO en Café Alameda. Cada corrida midió desde la respuesta 201 de la API y consultó el acuse persistido de la primera vista. La pantalla permaneció visible.

| Corrida | Desde el 201 hasta que la comanda apareció | `vistaEn - creadaEn` | Límite EQ12 |
|---|---:|---:|---:|
| 1 | 24 830 ms | 24 509 ms | 30 000 ms |
| 2 | 25 423 ms | 24 978 ms | 30 000 ms |
| 3 | 24 965 ms | 24 565 ms | 30 000 ms |
| Confirmación tras el ajuste visual | 25 456 ms | 25 014 ms | 30 000 ms |

El cambio de esquema conservó los 81 pedidos de la copia del avance 5, creó una comanda por pedido y dejó todas las líneas con estación. La prueba de cambios simultáneos terminó tres veces seguidas con las veinte rondas en verde. En cada ronda se actualizaron las dos comandas y el pedido quedó listo.

Se comprobó el tablero en Océano y Carbón a 390 y 1280 px. A 390 px el despacho se abre en una hoja. A 1280 px aparece como columna lateral. En las cuatro vistas los botones visibles de la barra y las comandas midieron al menos 44 px de alto y la página encajó en el ancho de la ventana.

Lighthouse 13.6.0 midió tres corridas por carta con Chromium 159, emulación móvil y la limitación de red y CPU del proyecto. Ambas cartas cumplieron los umbrales de LCP y accesibilidad en la compilación final.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2107 / 1900 / 2089 | 2089 ms | 100/100 |
| Café Alameda | 1997 / 1991 / 1668 | 1991 ms | 100/100 |

### Avance 7 · Caja

Medición del 29/11/2026 con Node.js 26.13.1, Jest y PostgreSQL 18.7 en Docker sobre macOS ARM64. La base de la revisión local es `890d7ef` y la huella SHA-256 del backend y frontend verificados empieza en `73f3d9a8e1df1311`. Los ensayos usaron la API REST y el rol `venddy_app` en una base de integración independiente. Se ejecutaron en tres corridas consecutivas, una dentro de la suite completa y dos con los escenarios de concurrencia seleccionados.

| Escenario | Perfil por corrida | Resultado |
|---|---|---|
| EQ03 · Mil reintentos del cobro | 1000 solicitudes con la misma clave, en 20 lotes de 50 | Un 201, 999 respuestas 200 con el mismo cobro y nota, un número correlativo y cero claves pendientes. |
| EQ03 · Cobro durante el cierre | 20 rondas con confirmación de cobro y arqueo simultáneos | Cada cobro confirmado aparece en el efectivo del arqueo. Los otros reciben 409 `turno-cerrado`. Cero cobros fuera del arqueo en las 60 rondas. |

El cambio de esquema conservó los 81 pedidos y las 81 comandas de una copia del avance 6. Las pruebas de correcciones verificaron que las unidades pendientes vuelven al stock y la cantidad de una comanda lista se registra como no devuelta.

Chromium verificó el cobro mixto con Yape y efectivo y la nota con su número, pagos y leyenda. La vista de impresión ocultó la interfaz y dejó la nota con un ancho de 80 mm. La muestra exportada tuvo una página. Se revisaron Océano y Carbón a 390 y 1280 px, con el detalle en hoja móvil y a la derecha en escritorio.

Lighthouse 13.6.0 midió tres corridas por carta con Chromium 159, emulación móvil y la limitación de red y CPU del proyecto.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2135 / 2096 / 2087 | 2096 ms | 100/100 |
| Café Alameda | 1676 / 1938 / 1984 | 1938 ms | 100/100 |

### Avance 8 · Catálogo e inventario

Medición del 30/11/2026 en una base local aislada con PostgreSQL 18.7 en Docker. Las solicitudes del ensayo usaron el rol de aplicación. El cambio de esquema se aplicó en una base vacía y sobre una copia con datos de Caja. Conservó los 17 pedidos y completó el número de pedido de las ocho reservas existentes, con cero diferencias frente al registro original. Productos, existencias y movimientos conservaron RLS forzado.

| Escenario | Perfil | Resultado |
|---|---|---|
| EQ03 · Mermas y pedidos simultáneos | 20 mermas y 20 pedidos compiten por 10 unidades. Tres ejecuciones consecutivas. | En cada ejecución se aceptaron exactamente 10 operaciones, con 10 movimientos de −1. Las otras 30 respondieron 422 y la existencia final fue cero. El bloqueo de fila y la restricción de PostgreSQL impiden saldos negativos. |
| RF-02 · Producto agotado desde la web | Se calienta la caché, el administrador desactiva la disponibilidad y se pide la carta inmediatamente después de recibir el 200. | La primera consulta mostró el producto no disponible en 20,3 ms en la vista previa de Café Alameda. El objetivo es ≤ 20 s. |

Chromium mostró Carta y Stock sin desbordamiento horizontal en Océano y Carbón a 390 y 1280 px. El editor abrió en una hoja en móvil y junto a la lista en escritorio. Los botones de ajuste rápido midieron 44 × 44 px. Los recortes vertical y horizontal enviados desde la interfaz se sirvieron como WebP de 1200 × 1500 px.

Lighthouse ejecutó tres corridas por carta con el perfil móvil del proyecto.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2242 / 2057 / 2089 | 2089 ms | 100/100 |
| Café Alameda | 1699 / 2042 / 1720 | 1720 ms | 100/100 |

### Avance 9 · Validación y cierre

Ensayo del 01/12/2026 con k6 2.4.0 sobre macOS ARM64 y Docker 29.3.1:
- **API:** la del avance 9, sobre la base `31421aa` con los cambios del avance aún sin commit. Corrió compilada en Docker; PostgreSQL 18.7 corrió sin límites en el mismo anfitrión.
- **Datos:** cada corrida empezó sobre `venddy_ensayo` recién preparada: 20 negocios de 15 mesas y 30 días de historial cobrado, unos 72 000 pedidos, más los dos negocios de la demostración.
- **Usuarios:** siguen el perfil del Sprint 1, con pausas entre acciones, y con 480 usuarios produjeron 28 solicitudes/s. Cada escalón sostuvo su carga 2 min después de 30 s de subida.
- **Configuración:** solo subió el límite por IP, porque todos los usuarios virtuales comparten una. El nivel de bitácora y el límite por mesa fueron los de producción.

Corrida `base`, con 0,5 CPU, 512 MB y caché de 20 s:

| Usuarios | Solicitudes/s | Carta p95 | Confirmar p95 | Llegada a cocina p95 | Errores | CPU máx. | Memoria máx. | EQ04 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 120 | 7,0 | 26 ms | 400 ms | 18 ms | 0,00 % | 30,9 % | 108 MiB | Cumple |
| 240 | 14,1 | 21 ms | 248 ms | 18 ms | 0,00 % | 30,0 % | 113 MiB | Cumple |
| 480 | 28,0 | 15 ms | 53 ms | 18 ms | 0,00 % | 27,2 % | 115 MiB | Cumple |
| 960 (pico doble) | 56,2 | 18 ms | 304 ms | 58 ms | 0,00 % | 47,0 % | 148 MiB | Cumple |
| 1 500 | 87,5 | 57 ms | 165 ms | 73 ms | 0,00 % | 50,6 % | 126 MiB | Cumple |
| 2 000 | 117,0 | 104 ms | 279 ms | 13 ms | 0,00 % | 48,8 % | 129 MiB | Cumple |

Ningún escalón incumplió los límites de EQ04 hasta 2 000 usuarios. Con 120 usuarios, el p95 de confirmación sale de unos cuatro pedidos: es casi el máximo, no un p95 estable.

Comparación con la misma base, escalón por escalón, en la forma «`base` → otra corrida»:

| Usuarios | Sin caché: carta p95 | Sin caché: confirmar p95 | 1 CPU y 1 GB: carta p95 | 1 CPU y 1 GB: confirmar p95 |
|---|---:|---:|---:|---:|
| 480 | 15 ms → 31 ms | 53 ms → 132 ms | 15 ms → 12 ms | 53 ms → 41 ms |
| 960 | 18 ms → 29 ms | 304 ms → 88 ms | 18 ms → 8 ms | 304 ms → 38 ms |
| 1 500 | 57 ms → 1 738 ms | 165 ms → 1 576 ms | 57 ms → 6 ms | 165 ms → 34 ms |
| 2 000 | 104 ms → 279 ms | 279 ms → 344 ms | 104 ms → 65 ms | 279 ms → 360 ms |

- **Sin caché:** el punto de quiebre fue 1 500 usuarios, por la carta y la confirmación. A 2 000 usuarios el p95 volvió bajo el límite; se informa tal cual.
- **Con 1 CPU y 1 GB (EQ11):** ningún escalón se quebró. Hasta 1 500 usuarios la carta bajó a 6 a 12 ms.
- **CPU:** `docker stats` mostró lecturas puntuales por encima del límite, 65,3 % con 0,5 CPU y 114,6 % con 1 CPU. Son ventanas de muestreo, no más CPU de la asignada.
- **Memoria:** el máximo fue 149 MiB, frente al límite de 512 MB.
- **Errores:** cero en las tres corridas.
- **Integridad:** aprobó al final de cada corrida, con 22 negocios, 72 251 pedidos y 72 220 cobros revisados y ninguna regla incumplida.
- **Llegada a cocina:** el medidor recibió las 251 comandas de cada corrida.
- **Índices:** los de `indices_de_consulta` se agregaron después de estas corridas, por el análisis de planes de [base de datos y caché](../03-diseño-de-software/diseño-interno/base-de-datos-y-cache.md).

Otras evidencias del cierre:
- **Newman:** la colección pasó con sus 5 carpetas, 40 solicitudes y 113 comprobaciones sobre una base recién sembrada. Repetida sobre la base de desarrollo, dejó la carta, el stock y el turno como estaban.
- **Consultas:** la revisión de planes recorrió las 121 consultas que envía la API en los recorridos de integración. Ninguna recorre una tabla completa ni todos los datos del negocio en una tabla que crece.

Verificación final del 01/12/2026:
- **Pruebas:** backend con 327 pruebas y 90,5 % de líneas; frontend con 106 pruebas y 82,1 % de líneas, sobre el mínimo nuevo de 80 %.
- **Recorridos:** Playwright pasó 18 de 18. Newman pasó contra la API compilada.
- **Lighthouse:** tres corridas por carta con el perfil móvil del proyecto.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2147 / 2135 / 2118 | 2135 ms | 100/100 |
| Café Alameda | 1965 / 1940 / 1938 | 1940 ms | 100/100 |

### Avance 10 · Reportes de ventas

Medición del 01/12/2026 con `npm run ensayo:reportes`: la API en Docker con 0,5 CPU y 512 MB sobre `venddy_ensayo`, con 22 negocios y unos 72 000 pedidos.

| Escenario | Medición | Resultado |
|---|---|---|
| EQ04 | Reporte de los últimos 30 días de un negocio al azar: 1 consulta/s durante 2 min, 120 consultas | p95 de 89 ms frente al límite de 3 s; mediana de 56 ms; p99 de 143 ms; máximo de 333 ms; 0 % de errores y ninguna iteración descartada. |
| EQ04 | Planes del reporte con `EXPLAIN (ANALYZE, BUFFERS)` y el rol de aplicación | 30 días de `ensayo-01`, con 3 487 cobros: unos 23 ms en la base. Un día: unos 2 ms, por los índices de fecha. Detalle en [base de datos y caché](../03-diseño-de-software/diseño-interno/base-de-datos-y-cache.md). |
| EQ01 | «Reporte con las ventas de un solo negocio» | Cada negocio ve solo sus cobros. |
| EQ02 | «Reporte sin permiso» | Caja recibe 403 `permiso-denegado`. |
| EQ03 | «CSV que cuadra con el reporte» | Las filas del CSV suman el total del reporte. |

Chromium mostró Reportes sin desbordamiento horizontal en Océano y Carbón a 390 y 1280 px, con los datos de `ensayo-01` y `ensayo-02`. En el teléfono los períodos van en una rejilla de tres por dos. Cada barra del gráfico mostró su ficha con el puntero y con las flechas.

Verificación del 01/12/2026:
- **Pruebas:** backend con 355 pruebas y 90,2 % de líneas; frontend con 132 pruebas, 84,0 % de líneas y 83,1 % de ramas.
- **Recorridos:** Playwright pasó 19 de 19, con «Reporte del día desde la web». Newman pasó 37 solicitudes y 106 comprobaciones contra la API compilada.
- **Lighthouse:** tres corridas por carta con el perfil móvil del proyecto.

| Carta | Tres corridas de LCP (ms) | EQ04 (≤ 2500 ms) | EQ13 (≥ 90/100) |
|---|---|---|---|
| Dulce Portal | 2114 / 2115 / 2113 | 2114 ms | 100/100 |
| Café Alameda | 2027 / 1989 / 1967 | 1989 ms | 100/100 |

### Acceso y revocación en la plataforma

Medición del 11/12/2026 con Node.js 26.13.1, Jest, la API Express y PostgreSQL 18.7 en Docker, en la base local de integración. Revisión base `aa3715d` con el cambio `administrar-negocios` aplicado localmente.

| Escenario | Medición | Resultado |
|---|---|---|
| EQ01 | «Sesión del personal en la plataforma» | HTTP 401, 0 operaciones aceptadas. |
| EQ02 | «Sesión del operador cerrada» y «Operador retirado de la lista» | HTTP 401 en ambos casos, 0 operaciones aceptadas. |
| EQ02 | «Suspensión de un negocio» | HTTP 401 con la sesión anterior del personal y 404 en la carta y el ingreso, 0 operaciones aceptadas. |

### Estado al cierre del Sprint 2

| Escenario | Resultado | Estado |
|---|---|---|
| EQ01 | Cero accesos cruzados en carta, pedidos, cocina, caja, catálogo y stock; RLS forzado en todas las tablas de negocio. | Cumple |
| EQ02 | Matriz de 18 decisiones correcta y cero operaciones aceptadas tras revocar. | Cumple |
| EQ03 | Mil reintentos dieron un pedido y un cobro; cero stock negativo con mermas y pedidos simultáneos; integridad aprobada después de 2 000 usuarios. | Cumple |
| EQ04 | En la corrida de `631f2fb`, con 0,5 CPU y 512 MiB, se cumplieron los umbrales hasta 2 000 usuarios. En ese escalón, carta registró p95 de 52 ms, confirmación 233 ms, cocina 71 ms y 0 % de errores HTTP. El reporte de 30 días registró p95 de 96 ms en 121 consultas. Lighthouse aprobó en ambas cartas. | Cumple en la corrida final |
| EQ05 | Cero dependencias prohibidas y ningún archivo de más de 300 líneas, en cada cambio del CI. | Cumple |
| EQ06 | Necesita el entorno objetivo. | Sprint 3 |
| EQ07 | Necesita la URL pública y su monitor. | Sprint 3 |
| EQ08 | Necesita la base gestionada y su copia. | Sprint 3 |
| EQ09 | `idSolicitud` en cada respuesta y bitácora sin secretos; falta la alerta. | Parcial |
| EQ10 | La imagen depende de todas las comprobaciones y RLS se revisa después de cada cambio de esquema. [Los cinco trabajos aprobaron en `main`](https://github.com/Alexismenethil/venddy-store-labs/actions/runs/46743177821). | CI verificado |
| EQ11 | El pico doble de 960 usuarios y el escalón de 2 000 cumplieron con 0,5 CPU en la corrida final. A 2 000, la API atendió 115,3 solicitudes por segundo y alcanzó 130 MiB de memoria. El ensayo con 1 CPU corresponde al avance anterior. | Pico doble y escalón de 2 000 verificados |
| EQ12 | Comanda perdida visible en unos 25 s, por debajo de 30 s. | Cumple |
| EQ13 | Accesibilidad 100 en Lighthouse; la prueba con cinco personas está preparada y falta realizarla. | Parcial |

La corrida anterior de `c638399` registró un p95 de carta de 596 ms a 2 000 usuarios, por encima del límite de 500 ms. La corrida posterior de `631f2fb` aprobó los umbrales y la revisión de integridad examinó 72 251 pedidos sin infracciones. Los resultados describen dos corridas de laboratorio con carga ficticia.
