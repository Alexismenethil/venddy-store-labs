# Base de datos y caché

Análisis de cómo Venddy usa PostgreSQL 18 y la caché de la carta, con las mediciones del cierre del Sprint 2. Las rutas son relativas a `backend/`.

## Tablas por módulo

Cada módulo escribe solo sus tablas (ADR-007). Cuando un caso de uso necesita datos de otro módulo, los pide por el contrato de su `index.ts`, dentro de la misma transacción.

| Módulo | Tablas |
|---|---|
| Plataforma | `negocios`, `sesiones_de_operador` |
| Catálogo | `temas_de_carta`, `secciones`, `productos`, `tamanos`, `sabores`, `toppings`, `productos_sabores`, `productos_toppings` |
| Inventario | `existencias`, `reservas`, `movimientos_de_existencia` |
| Pedidos | `mesas`, `pedidos`, `lineas_de_pedido`, `contadores_de_pedidos`, `claves_de_idempotencia`, `estaciones`, `secciones_en_estacion`, `personal_en_estacion`, `comandas`, `retiros_de_pedido` |
| Caja | `turnos_de_caja`, `movimientos_de_caja`, `cobros`, `pagos_de_cobro`, `claves_de_cobro`, `contadores_de_notas` |
| Administración | `personal`, `sesiones_de_personal` |
| Reportes | Ninguna: lee por los contratos de Caja y Pedidos. |

Todas las tablas de negocio llevan `negocio_id` y una clave compuesta `(negocio_id, id)`. Las relaciones entre tablas de un negocio usan esa clave, así que una fila nunca apunta a la de otro negocio.

El registro `negocios` y `sesiones_de_operador` pertenecen a la plataforma y se consultan sin contexto de negocio. En `negocios`, el rol de aplicación puede insertar y actualizar el estado, `pagado_hasta` y `actualizado_en`. En `sesiones_de_operador` puede leer, insertar y guardar la revocación. La consulta de sesión usa el índice único sobre el resumen SHA-256 del token.

## Integridad en la base

PostgreSQL rechaza lo que la aplicación no debería escribir, aunque el código tenga un error:
- **Importes en céntimos** (`bigint`) con `CHECK`: un subtotal es precio por cantidad no retirada, un pago en efectivo recibe al menos su monto y un arqueo cerrado guarda su diferencia exacta.
- **Estados coherentes:** un pedido anulado tiene motivo, autor y fecha, y no tiene cobro; un movimiento de stock cumple las reglas de su tipo (reserva, devolución, conteo, entrada o merma).
- **Unicidad que sostiene el negocio:** número de pedido y de nota por negocio, una clave de idempotencia por negocio, una comanda por estación y pedido, y un solo turno abierto por negocio, con el índice parcial `turno_activo_por_negocio`.
- **Stock nunca negativo:** `CHECK (cantidad >= 0)` en `existencias`.
- **Claves foráneas diferidas** donde dos módulos escriben en la misma transacción, como línea con estación, existencia con producto y pedido con cobro. Así el orden de escritura entre módulos no rompe la transacción, y la base igual valida al confirmar.

## Transacciones y concurrencia

`UnidadDeTrabajoPrisma` abre una transacción por caso de uso y fija `app.negocio_id` con `set_config(..., true)`, que vale solo dentro de esa transacción.

| Situación | Cómo se resuelve | Prueba |
|---|---|---|
| Lectura de la carta | `REPEATABLE READ` y `READ ONLY`: catálogo, tema y existencias salen de una misma foto de la base. | «Producto sin stock en la carta» |
| Escrituras | `READ COMMITTED` con bloqueos explícitos, plazo de 8 s y espera máxima de 8 s por conexión. | — |
| Mismo pedido enviado muchas veces | La clave se reclama con `INSERT ... ON CONFLICT` y una huella SHA-256 del contenido; otra huella responde 409. | «Mil reintentos concurrentes» |
| Número correlativo | `UPDATE contadores_de_pedidos ... RETURNING` toma el bloqueo de la fila del negocio. | «Número correlativo por negocio» |
| Última unidad de stock | `SELECT ... FOR UPDATE` en orden de id, luego `UPDATE ... WHERE cantidad >= n`. El orden fijo evita bloqueos mutuos. | «Última unidad disputada», «Mermas y pedidos simultáneos» |
| Cobro y cierre de caja a la vez | El turno se bloquea con `FOR UPDATE` en ambos casos de uso; un cobro que llega tarde recibe `turno-cerrado`. | «Cobro durante el cierre» |
| Dos administradores editan un producto | Columna `version`: `UPDATE ... WHERE version = $v` y 409 `producto-cambiado`. | «Edición con datos viejos» |
| Escrituras del catálogo | `pg_advisory_xact_lock` por negocio, para que el orden `max(orden)+1` no se repita. | «Sección nueva al final» |
| Mismo ajuste de stock repetido | Bloqueo consultivo por clave, bloqueo de la existencia y la clave guardada en el movimiento. | «Ajuste reenviado con su clave» |
| Dos altas con el mismo subdominio | El índice único deja confirmar una sola transacción. En la otra, el alta responde 409. | «Altas simultáneas con el mismo subdominio» |
| Suspensión del negocio | El bloqueo de fila serializa los cambios de estado y pago. La revocación del personal se confirma con la suspensión. | «Suspensión de un negocio» |

## Aislamiento por negocio

- **RLS forzado** en todas las tablas con `negocio_id`: la política `aislamiento_por_negocio` compara cada fila con `current_setting('app.negocio_id')` al leer y al escribir. Sin contexto, la API no ve ninguna fila.
- **Dos roles:**
  - `venddy_propietario` aplica los cambios de esquema;
  - `venddy_app`, sin `BYPASSRLS`, atiende la API con permisos por tabla y por columna. Por ejemplo, en `pedidos` solo puede actualizar el estado, el total, el cobro y la anulación.
- **Prueba:** «Tablas de negocio con RLS forzado» recorre el catálogo de PostgreSQL y falla si una tabla nueva queda sin política.

## Índices y planes

Cada consulta frecuente tiene un índice que empieza por `negocio_id`. Así la política de RLS y el filtro de la consulta usan el mismo índice. «Consultas de la API con índice» registra las más de 100 consultas que la API envía en los recorridos de integración y revisa el plan de cada una sobre un negocio con 30 días de historial. Falla si alguna recorre una tabla completa o, en una tabla que crece, todos los datos del negocio.

Planes medidos el 01/12/2026 sobre `venddy_ensayo` con `EXPLAIN (ANALYZE, BUFFERS)` y el rol `venddy_app`, en el negocio `ensayo-01`. Ese negocio tiene 3 609 pedidos, 3 609 comandas y 903 movimientos de stock, dentro de una base de 22 negocios y unos 72 000 pedidos.

| Consulta | Índice usado | Filas leídas | Tiempo | Búferes |
|---|---|---:|---:|---:|
| Pedido por clave de idempotencia | `claves_de_idempotencia_pkey (negocio_id, clave)` | 1 | 0,04 ms | 4 |
| Seguimiento: pedido y sus líneas | `pedidos_pkey` y `lineas_de_pedido (negocio_id, pedido_id, estacion_id)` | 2 | 1,3 ms | 12 |
| Cuentas por cobrar | parcial `pedidos_cuenta_abierta` | 1 | 0,67 ms | 8 |
| Tablero de cocina | parciales `comandas_pendientes` y `comandas_listas`, unidos con `BitmapOr` | 9 | 0,55 ms | 47 |
| Historial de stock, 51 movimientos | `movimientos_de_existencia (negocio_id, existencia_id, id DESC)` | 903 | 0,53 ms | 32 |
| Turno abierto con `FOR UPDATE` | parcial `turno_activo_por_negocio` | 1 | 0,08 ms | 2 |
| Productos de la carta | recorrido de `productos`, con 220 filas en toda la base | 220 | 0,66 ms | 15 |

Con 903 movimientos, el historial ordena en memoria en vez de recorrer el índice al revés: a ese tamaño es más barato, y el planificador cambia de camino cuando la tabla crece. Los productos se recorren completos por la misma razón: la tabla entera cabe en 15 búferes.

**Hallazgo del análisis con volumen.** Con RLS, PostgreSQL solo usa como condición de índice las comparaciones `leakproof`, para que una consulta no pueda revelar filas de otro negocio a través de un error. La igualdad entre enums no es `leakproof`:
- el tablero de cocina usaba el índice `(negocio_id, estacion_id, estado, creada_en)` solo hasta la estación y filtraba el estado después;
- leía 3 617 comandas para mostrar 9, con 2,8 ms y 124 búferes, y el costo crecía con el historial.

El cambio de esquema `indices_de_consulta` agrega dos índices parciales, `comandas_pendientes` y `comandas_listas`, que llevan el estado en su predicado y no en la condición. Ahora el tablero lee solo las comandas activas y no depende del historial. La consulta de la API no cambió.

### Reporte de ventas

El reporte hace siete consultas agregadas en una transacción de solo lectura, y el CSV una más. El cambio de esquema `reportes_de_ventas` agrega `cobros (negocio_id, creado_en)`, `turnos_de_caja (negocio_id, abierto_en)` y los parciales `pedidos_cobrados` y `pedidos_anulados`.

Planes del 01/12/2026 sobre `ensayo-01`, que tiene 30 días de historial con 3 487 cobros, con el rol `venddy_app`:

| Consulta | 30 días: camino y filas | 30 días | Un día: camino y filas | Un día |
|---|---|---:|---|---:|
| Ventas por día y hora | `cobros (negocio_id, creado_en)`, 3 487 cobros | 4,0 ms | el mismo índice, 127 cobros | 0,37 ms |
| Ventas de la referencia | `cobros (negocio_id, creado_en)`, 120 cobros | 0,17 ms | el mismo índice, 120 cobros | 0,19 ms |
| Medios de pago | cobros por fecha y pagos del negocio unidos por hash, 3 607 pagos | 2,2 ms | cobros por fecha y un pago por cobro con `pagos_de_cobro_pkey` | 0,34 ms |
| Turnos con su cantidad de cobros | `turnos_de_caja (negocio_id, abierto_en)`, 30 turnos; los cobros salen del índice sin leer la tabla | 1,3 ms | el mismo índice, 2 turnos | 0,13 ms |
| Productos más vendidos | todas las líneas del negocio unidos por hash, 8 043 líneas | 11,7 ms | parcial `pedidos_cobrados`, 128 pedidos | 0,63 ms |
| Unidades vendidas | igual que los productos | 4,0 ms | parcial `pedidos_cobrados`, 128 pedidos | 0,35 ms |
| Pedidos anulados | parcial `pedidos_anulados` | 0,04 ms | el mismo índice | 0,04 ms |
| Comprobantes del CSV | cobros por fecha y pagos del negocio unidos por hash, 3 487 filas | 7,2 ms | cobros por fecha y un pago por cobro | 0,59 ms |

El reporte de 30 días suma unos 23 ms en la base, y el de un día unos 2 ms. En 30 días el rango cubre casi todo el historial de `ensayo-01`, así que leer todas sus líneas cuesta menos que ir pedido por pedido. Cuando el rango es una parte chica del historial, como en el reporte de un día, el planificador pasa a los índices de fecha. «Consultas de la API con índice» revisa el recorrido de reportes con un día sobre un negocio con 30 días de historial.

## Pool de conexiones

- Cada instancia abre como máximo `CONEXIONES_MAXIMAS` conexiones, 10 por defecto.
- Una transacción espera hasta 8 s por una conexión y dura hasta 8 s. Si no la obtiene, la solicitud falla con 500 y queda en la bitácora con su `idSolicitud`.
- Con 0,5 CPU la API se satura antes que PostgreSQL, como muestra el ensayo por escalones. Más conexiones no ayudan a una instancia limitada por CPU.

## Cambios de esquema

- Prisma genera el SQL de tablas e índices. El SQL de RLS, `CHECK`, índices parciales, permisos y rellenos se escribe a mano en el mismo cambio.
- `npm run esquema:aplicar` ejecuta `prisma migrate deploy` con el rol propietario. Cada cambio se ensaya antes sobre una copia con los datos del avance anterior.
- Un cambio ya aplicado no se edita. Una corrección va en un cambio nuevo, porque `migrate deploy` no detecta un archivo editado después de aplicarse.

## Caché de la carta

`CartaEnCache` (patrón Decorator, ADR-003) envuelve al repositorio de la carta:
- **Vigencia:** 20 s por negocio, configurable con `CARTA_TTL_MS` hasta 20 000. Con 0 lee la base en cada consulta.
- **Una sola lectura:** las consultas simultáneas de una carta vencida comparten la misma promesa, así que el catálogo se lee una vez («Consultas simultáneas sin caché»).
- **Invalidación:** Catálogo e Inventario invalidan la carta del negocio después de confirmar. En la instancia que atendió el cambio se ve en la siguiente consulta, y en otra instancia en 20 s o menos.
- **`ETag`:** la respuesta lleva `Cache-Control: no-cache`, y si la carta no cambió el navegador recibe 304 sin cuerpo.
- **Memoria acotada:** como máximo 1 000 negocios por instancia; al superarlo se descarta la carta más antigua.
- **Sin Redis:** con una instancia, una caché en memoria basta y no agrega un servicio que operar. Con varias, cada una invalida la suya y el TTL acota la diferencia.

### Caché bajo carga

Medición del 01/12/2026 con el ensayo por escalones y la API a 0,5 CPU y 512 MB. Las corridas `base` y `sin-cache` usaron la misma base recién preparada.

| Usuarios | Carta p95 con caché → sin caché | Confirmar p95 | CPU máxima |
|---|---:|---:|---:|
| 480 | 15 ms → 31 ms | 53 ms → 132 ms | 27,2 % → 41,3 % |
| 960 | 18 ms → 29 ms | 304 ms → 88 ms | 47,0 % → 40,3 % |
| 1 500 | 57 ms → 1 738 ms | 165 ms → 1 576 ms | 50,6 % → 65,3 % |
| 2 000 | 104 ms → 279 ms | 279 ms → 344 ms | 48,8 % → 52,2 % |

- Con la caché, ningún escalón incumplió EQ04 hasta 2 000 usuarios.
- Sin caché, el escalón de 1 500 usuarios se quebró: la carta y la confirmación superaron sus límites con la CPU saturada. Ambas compiten por la misma media CPU, así que la caché también protege la confirmación de pedidos.
- Sin caché, a 2 000 usuarios el p95 volvió a 279 ms: el quiebre no se repitió en el escalón siguiente. Se informa tal cual.
- En el avance 2, a 32 consultas/s, la diferencia fue de 11,48 ms frente a 12,81 ms. La caché pesa cuando la CPU se satura, no en el pico normal.
