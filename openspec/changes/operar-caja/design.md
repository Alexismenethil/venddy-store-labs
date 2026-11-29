# Design

## Context

Con el avance 6 el pedido va de la carta a la cocina y se entrega. Falta cerrarlo en la caja y poder corregirlo. La arquitectura ya reparte el trabajo:
- **Caja y ventas** guarda turnos, cobros, medios de pago, notas internas y cierres (`02-arquitectura-software/arquitectura-inicial.md`).
- **Pedidos y cocina** es dueño de la anulación (`componentes-arquitectonicos.md`).
- **Operaciones atómicas:** «Cobrar» confirma junto el cobro, los medios de pago, la nota interna y el estado del pedido. «Anular pedido» confirma junto el estado, la devolución de stock y el movimiento con motivo y autor.
- **C4 nivel 3:** Caja cierra el pedido cobrado por un contrato público de Pedidos, en la misma transacción.
- **RC12:** se registran los medios recibidos, sin pasarela ni facturación electrónica.

Lo que se reutiliza:
- la unidad de trabajo con `enNegocio` y RLS forzado;
- la idempotencia del avance 4: clave por negocio, huella y `ON CONFLICT`;
- el contador correlativo con bloqueo de fila del número de pedido;
- `exigirPermiso` con `cobrar-y-anular` y `turno-y-arqueo`;
- el bloqueo `FOR UPDATE` del pedido y los avisos `comanda:actualizada` del avance 6;
- la impresión de una sola tarjeta que usa el QR de mesa.

## Goals / Non-Goals

**Goals:**
- Un turno que explica cada sol del cajón: fondo, cobros en efectivo, ingresos, retiros y diferencia.
- Cobros que no se duplican ni cobran un importe desactualizado, con pagos que suman exactamente el total.
- Una nota interna correlativa y reimprimible que nadie confunda con un comprobante tributario.
- Anular y quitar unidades sin descuadrar el stock, avisando a la cocina.
- Pantalla de caja al nivel visual de la carta.

**Non-Goals:**
- Devolver el dinero de un pedido cobrado.
- Descuentos, propinas y agregar productos desde la caja.
- Varias cajas abiertas a la vez en un negocio.
- Avisos en tiempo real para la caja.
- Reportes por intervalo (RF-10) y fidelidad (RF-12).

## Decisions

### 1. Módulo `caja` y contratos con Pedidos e Inventario

| Capa | Piezas |
|---|---|
| `dominio` | `MedioDePago`; `validarPagos(total, pagos)`, que devuelve el vuelto; `efectivoEsperado(turno)`; `arqueo(esperado, contado, observacion)`; `numeroDeNota(n)`, que da `NV-000042` |
| `aplicacion` | `AbrirTurno`, `ConsultarTurno`, `RegistrarMovimiento`, `CerrarTurno`, `ConsultarCuentas`, `Cobrar`, `ListarCobros` y `ConsultarNota`; puertos `RepositorioDeTurnos` y `RepositorioDeCobros` |
| `infraestructura` | repositorios Prisma |
| `presentacion` | `caja.rutas.ts` con `exigirPermiso('turno-y-arqueo')` para el turno y `exigirPermiso('cobrar-y-anular')` para cuentas y cobros |

`pedidos` exporta a Caja dos contratos:
- `CuentasPorCobrar`, que lee los pedidos sin cobrar con sus líneas;
- `CierreDePedidos`, que bloquea los pedidos para cobrarlos y los marca cobrados.

La anulación y el retiro de unidades viven en `pedidos`, como `AnularPedido` y `RetirarUnidades`, con la devolución del contrato de `inventario`. Sus rutas, `pedidos/{id}/anulacion` y `pedidos/{id}/lineas/{indice}/cantidad`, exigen `cobrar-y-anular`.

Las dependencias quedan Caja → Pedidos → Inventario y Catálogo, sin ciclos; la revisión de arquitectura lo comprueba.

Alternativas descartadas:
- **Anular desde Caja:** Caja escribiría pedidos y comandas, o Pedidos dependería de Caja y habría un ciclo.
- **Un solo módulo de ventas con pedidos y caja:** la arquitectura los separa, y Reportes leerá a Caja por su propio contrato.

### 2. Un turno abierto por negocio, bloqueado al operar

| Tabla | Clave | Contenido |
|---|---|---|
| `turnos_de_caja` | `id`; único parcial `(negocio_id) WHERE cerrado_en IS NULL` | quién abrió y cuándo, y fondo; al cerrar, quién cerró, efectivo esperado, contado, diferencia, observación y `totales_por_medio` |
| `movimientos_de_caja` | `id` | tipo (`ingreso` o `retiro`), monto, concepto, autor y hora |

El efectivo esperado es el fondo, más la parte en efectivo de cada cobro, más los ingresos y menos los retiros. El vuelto no entra: sale del mismo efectivo recibido.

El cierre guarda el arqueo tal como se calculó, así una corrección posterior no lo reescribe. Una diferencia distinta de cero exige observación.

Cobro, movimiento y cierre toman `FOR UPDATE` sobre el turno abierto. Así un cobro entra en el arqueo de su turno o encuentra el turno cerrado, nunca queda entre los dos. Esto serializa los cobros de un negocio, algo que no se nota con 8 pedidos por minuto.

Alternativas descartadas:
- **Caja por día:** un negocio puede tener dos turnos en el día, y cada uno tiene responsable y arqueo propios.
- **Varias cajas abiertas:** la iteración 1 tiene una caja por negocio; varias cajas pedirían un identificador de caja en cada turno.

### 3. Cobro con el total del servidor, pagos que cuadran e idempotencia

| Tabla | Clave | Contenido |
|---|---|---|
| `cobros` | `id`; único `(negocio_id, numero)` | turno, número de nota, mesa y cajero copiados, total, vuelto y hora |
| `pagos_de_cobro` | `(negocio_id, cobro_id, medio)` | monto y, solo en efectivo, lo recibido |
| `claves_de_cobro` | `(negocio_id, clave)` | huella, cobro y vencimiento a 24 h |
| `contadores_de_notas` | `negocio_id` | último número emitido |

`Cobrar` corre en una unidad de trabajo:
1. **Clave:** la reclama como en el avance 4. Con la misma clave y la misma huella devuelve el cobro anterior con 200, aunque el turno ya se haya cerrado.
2. **Turno:** lo bloquea. Sin turno abierto responde 409 `turno-cerrado`.
3. **Pedidos:** `CierreDePedidos` los bloquea en orden de `id`.
   - Uno que no existe da 404 `pedido-no-encontrado`.
   - Uno anulado da 409 `pedido-anulado`.
   - Uno cobrado da 409 `pedido-cobrado`.
   - Pedidos de mesas distintas dan 422 `cuenta-no-valida`.
4. **Total:** suma el de los pedidos y lo compara con el que envió la caja. Si no coincide responde 409 `importe-cambiado`, para no cobrar una cuenta que alguien corrigió mientras la hoja estaba abierta.
5. **Pagos:** `validarPagos` exige medios distintos, cada uno mayor que cero, que sumen el total, y el efectivo recibido igual o mayor que su parte. Si no, 422 `pagos-no-cuadran`.
6. **Número de nota:** `UPDATE contadores_de_notas SET ultimo = ultimo + 1 ... RETURNING ultimo`, que crea la fila si no existe.
7. **Registro:** guarda el cobro y sus pagos; `CierreDePedidos` marca los pedidos con `cobro_id` y `cobrado_en`; la clave queda completa.

La huella resume los pedidos ordenados, el total y los pagos ordenados por medio.

Alternativas descartadas:
- **Cobrar pedido por pedido:** una mesa paga su cuenta junta.
- **Cobrar el total que manda el navegador:** el servidor recalcula, igual que con los precios del pedido (RF-04).
- **Un medio «mixto»:** perdería el desglose que necesita el arqueo.

### 4. Nota de venta interna

La nota se arma al leerla: el cobro y sus pagos vienen de Caja, y las líneas de los pedidos del contrato de Pedidos. Un pedido cobrado ya no cambia, así que la nota es estable.
- **Número:** `NV-` y seis dígitos, correlativo por negocio.
- **Contenido:** fecha y hora, mesa, pedidos, líneas con su importe, total, pagos, recibido y vuelto, y cajero.
- **Leyenda:** «Nota de venta interna. Documento sin validez tributaria; no reemplaza un comprobante electrónico.»
- **Impresión:** la web imprime una tarjeta de 80 mm con estilos de impresión, la misma técnica del QR de mesa; el navegador también la guarda como PDF.
- **Reimpresión:** `GET /caja/cobros` lista los cobros del turno abierto o, sin turno, del último cerrado. Así se reimprime una nota justo después del cierre.

Alternativas descartadas:
- **Comprobante electrónico:** RC12 lo deja fuera.
- **PDF en el servidor:** suma una dependencia para lo que el navegador ya hace.

### 5. Anulación y retiro: lo no preparado vuelve al stock

| Situación de la línea | Unidades retiradas |
|---|---|
| Su comanda está `pendiente` | Vuelven al stock |
| Su comanda está `lista` | No vuelven; quedan registradas como no devueltas |

Si la cocina ya preparó algo, devolverlo inflaría el stock con porciones que no existen.

Cada operación bloquea el pedido con el mismo `FOR UPDATE` que usa la cocina. Si la cocina marca lista primero, esas unidades ya no vuelven; si la anulación entra primero, la cocina recibe 409 `pedido-cerrado`.

Qué cambia en los datos:
- `lineas_de_pedido.cantidad_retirada`, con el subtotal de la línea y el total del pedido recalculados;
- `retiros_de_pedido` deja una fila por línea afectada, con cantidad, devueltas, motivo, autor, hora y si fue anulación;
- una comanda sin unidades activas queda `anulada`; el pedido se recalcula sin ellas, y si todas quedan anuladas, el pedido queda `anulado`;
- el pedido guarda `anulado_en`, quién anuló y el motivo;
- `inventario.devolver` suma a cada existencia y escribe un movimiento `devolucion` con su origen (el retiro) y su autor, único por origen y existencia.

`PUT .../cantidad` recibe la cantidad de destino, como el estado de la comanda en el avance 6: un reintento no retira dos veces. Después de confirmar se emite `comanda:actualizada` a cada estación afectada.

Un pedido cobrado responde 409 `pedido-cobrado`. Devolver dinero queda fuera de este avance.

Alternativas descartadas:
- **Devolver todo lo reservado:** contaría como disponibles porciones ya preparadas.
- **Editar libremente desde la caja:** agregar productos o cambiar precios desde la caja duplicaría las reglas de la carta. Un pedido nuevo conserva precios y stock en un solo lugar.

### 6. Contrato OpenAPI

Todas las rutas cuelgan de `/api/v1/negocios/{subdominio}` y usan `sesionDePersonal`.

| Método y ruta | Permiso | Respuestas específicas |
|---|---|---|
| `GET /caja/turno` | `turno-y-arqueo` | 200, 401, 403 |
| `POST /caja/turno` | `turno-y-arqueo` | 201, 401, 403, 409 |
| `POST /caja/turno/movimientos` | `turno-y-arqueo` | 201, 401, 403, 409, 422 |
| `POST /caja/turno/cierre` | `turno-y-arqueo` | 200, 401, 403, 409, 422 |
| `GET /caja/cuentas` | `cobrar-y-anular` | 200, 401, 403 |
| `POST /caja/cobros` | `cobrar-y-anular` | 200, 201, 400, 401, 403, 404, 409, 422 |
| `GET /caja/cobros` | `cobrar-y-anular` | 200, 401, 403 |
| `GET /caja/cobros/{id}` | `cobrar-y-anular` | 200, 401, 403, 404 |
| `POST /pedidos/{id}/anulacion` | `cobrar-y-anular` | 200, 401, 403, 404, 409 |
| `PUT /pedidos/{id}/lineas/{indice}/cantidad` | `cobrar-y-anular` | 200, 401, 403, 404, 409, 422 |

- **Esquemas:** `TurnoDeCaja`, `AperturaDeTurno`, `MovimientoDeCaja`, `CierreDeTurno`, `Arqueo`, `CuentaPorCobrar`, `SolicitudDeCobro`, `PagoDeCobro`, `Cobro`, `NotaDeVenta`, `AnulacionDePedido` y `CantidadDeLinea`.
- **Problemas nuevos:**
  - 409: `turno-abierto`, `turno-cerrado`, `importe-cambiado`, `pedido-cobrado` y `pedido-anulado`;
  - 422: `efectivo-insuficiente`, `observacion-requerida`, `pagos-no-cuadran`, `cuenta-no-valida` y `cantidad-no-valida`;
  - 404: `cobro-no-encontrado` y `linea-no-encontrada`.
- **Problemas reutilizados:** `clave-de-idempotencia-reutilizada`, `solicitud-invalida`, `pedido-no-encontrado`, `pedido-cerrado`, `permiso-denegado` y `sesion-no-valida`.

### 7. Índices y orden de los bloqueos

- `pedidos (negocio_id, mesa_id, recibido_en) WHERE cobro_id IS NULL AND anulado_en IS NULL` sirve a las cuentas por cobrar.
- `cobros (negocio_id, turno_id, creado_en)` sirve a los cobros del turno.
- `retiros_de_pedido (negocio_id, pedido_id)` sirve a la auditoría del pedido.
- **Orden de los bloqueos:** turno, después pedidos en orden de `id`, después el contador de notas. La cocina, la anulación y el retiro bloquean solo pedidos, así que no hay esperas cruzadas.
- **Sin caché:** RC07 pide el estado persistido para cobrar.

### 8. Pantalla de la caja según la guía visual

La caja usa los mismos tokens, utilidades y hojas (`hoja`, `rotulo`, `filete`, `cambia`) que la carta y la cocina.

| Pieza | Diseño |
|---|---|
| Marco | Desde `lg`, dos columnas: cuentas a la izquierda y detalle a la derecha. En pantallas angostas, el detalle se abre en una hoja. |
| Barra del turno | Negocio, «Turno abierto desde 08:02» y efectivo esperado, con «Movimiento», «Cobros del turno», «Cerrar turno», la persona y «Salir». |
| Cuentas | Una tarjeta por mesa: nombre en `font-display`, pedidos, total tabular y espera desde el pedido más antiguo. El estado de cada pedido va en una pastilla. |
| Detalle | Pedidos con sus líneas y, por línea, «Quitar» con selector de cantidad; «Anular pedido»; pie fijo con el total y «Cobrar». |
| Hoja de cobro | Pedidos incluidos (todos marcados), total grande y modo único o mixto.<br>Medios en baldosas de 64 px: Efectivo, Yape, Plin, Tarjeta y Transferencia, con nombre e icono propio, sin logotipos de terceros.<br>Efectivo con montos rápidos (exacto, S/ 50, S/ 100) y el vuelto grande.<br>Mixto con un monto por medio, «Completar saldo» y la indicación «Falta S/ 4.00» o «Sobra S/ 1.00»; «Cobrar» se habilita solo cuando cuadra. |
| Nota | Tarjeta de 80 mm con el negocio, `NV-000042`, fecha, mesa, líneas, total, pagos, recibido y vuelto, cajero y leyenda. Botones «Imprimir» y «Listo». |
| Turno | Sin turno, un estado vacío con un solo campo, «Fondo inicial» («Puedes abrir con S/ 0.00 si no dejas efectivo para vuelto.»).<br>El cierre muestra el efectivo esperado, «Efectivo contado» y la diferencia en vivo: con marca si cuadra, y con el color de demora del avance 6 si falta o sobra. Con diferencia, la observación es obligatoria. |
| Cobros del turno | Lista con número de nota, mesa, total, medios y hora, y «Reimprimir». |
| Anulación y retiro | Hoja con el motivo (mínimo 10 caracteres, «Ej. El cliente se retiró») y una confirmación con lo que cambia; muestra el problema de la API. |
| Montos | Se escriben en soles y viajan en céntimos enteros; cifras tabulares. |
| Estados | «Caja en calma» sin cuentas, esqueleto al cargar, y relectura cada 25 s, al volver a estar visible y después de cada operación. |

Piezas en `src/componentes/caja/`:
- `caja-del-negocio.tsx`;
- `barra-del-turno.tsx`;
- `cuentas.tsx`;
- `detalle-de-cuenta.tsx`;
- `hoja-de-cobro.tsx`;
- `nota-de-venta.tsx`;
- `turno-de-caja.tsx`;
- `movimiento-de-caja.tsx`;
- `cobros-del-turno.tsx`;
- `use-caja.ts`.

Las funciones de la API van en `src/lib/api-de-caja.ts` y la conversión de soles a céntimos en `src/lib/montos.ts`.

La cocina suma el aviso «Pedido N.º 12 anulado. No lo prepares.», que se cierra solo a los 12 s. «Mis pedidos» suma el estado «Anulado».

### 9. Pruebas

| Nivel | Pruebas |
|---|---|
| Dominio | `validarPagos` (sumas, medios repetidos y efectivo insuficiente), `efectivoEsperado`, `arqueo` y `numeroDeNota` |
| Integración con PostgreSQL | turno, cobro único y mixto, «Mil reintentos del cobro» con 50 a la vez, «Cobro durante el cierre» en 20 rondas y tres ejecuciones, anulación y retiro con stock, RLS de las tablas nuevas |
| Web con Jest | apertura, arqueo, vuelto, relectura, nota, anulación, retiro, aviso de la cocina y «Mis pedidos» |
| Playwright | «Cobro mixto desde la web» |

El recorrido de caja usa Café Alameda con una mesa propia creada por la API. Abre el turno si no hay uno y lo cierra al terminar con el efectivo esperado que da la API. Los nombres de los escenarios son los de las pruebas.

## Risks / Trade-offs

- **Un turno compartido:** si dos personas cobran a la vez, el arqueo es del turno, no de cada persona. Cada cobro conserva su cajero.
- **Cobros en fila:** el bloqueo del turno serializa los cobros de un negocio. Con más cajas habría que pasar a un turno por caja.
- **Sin devolución de dinero:** un error después de cobrar se resuelve fuera del sistema hasta que exista ese flujo. La nota queda como se emitió.
- **Impresión:** depende del navegador y del controlador de la impresora térmica. La nota también se guarda como PDF desde el diálogo de impresión.

## Migration Plan

1. **Cambio de esquema `caja_y_anulaciones`:**
   - enums `medio_de_pago` y `tipo_de_movimiento_de_caja`, y `anulada` en `estado_de_comanda`;
   - tablas `turnos_de_caja`, `movimientos_de_caja`, `cobros`, `pagos_de_cobro`, `claves_de_cobro`, `contadores_de_notas` y `retiros_de_pedido`;
   - en `pedidos`: `cobro_id`, `cobrado_en`, `anulado_en`, `anulado_por_id` y `motivo_de_anulacion`; en `lineas_de_pedido`: `cantidad_retirada`;
   - en `movimientos_de_existencia`: `origen_id`, `personal_id` y `creado_en`, con la restricción única por origen y existencia;
   - `CHECK` de montos y cantidades, RLS forzado con `aislar_por_negocio`, y permisos de `venddy_app` sin DELETE en las tablas nuevas.
2. **Semilla:** sin turnos ni cobros. El PIN de Luis pasa a `frontend/e2e/ayuda/personal.ts`.
3. **Dependencias y variables:** no hay nuevas.
4. **Reversión:** el código puede volver al avance 6. Las tablas nuevas quedan sin uso y las columnas nuevas de `pedidos`, vacías.
