# Diseño interno de Pedidos

![Clases y contratos de Pedidos](../../../img/nivel4-clases.png)

| Pieza | Responsabilidad |
|---|---|
| `Carrito` | Selección inmutable de un negocio; cantidades y total tentativo. |
| `Producto` | Categoría, precio en céntimos, stock y pertenencia empresarial. |
| `Pedido` / `LineaPedido` | Identidad, negocio, mesa, líneas confirmadas, total y estados. `LineaPedido` es interfaz, no una clase separada. |
| `RegistrarPedidoCasoUso` | Valida contexto y carrito, solicita registro y después avisa. |
| `RepositorioPedidos` / `RegistroPedido` | Contrato de registro atómico, consulta e idempotencia por negocio; datos de entrada. |
| `NotificadorPedido` | Contrato para avisar de un pedido confirmado. |
| Adaptadores | Implementan persistencia/avisos fuera de las reglas del núcleo. |

![Secuencia del registro](../../../img/nivel4-secuencia.png)

Primero se reconoce un intento existente. Para un pedido nuevo se releen precios/stock y se validan todas las líneas antes de escribir. Pedido y reserva se conservan juntos. El fallo del aviso no deshace un registro confirmado. El cobro es otro caso de uso de Caja.

En PostgreSQL, la unidad de trabajo fija el contexto de negocio y comparte una única transacción entre Pedidos, Catálogo e Inventario. Las restricciones y los bloqueos de fila protegen la reserva y el número correlativo ante solicitudes simultáneas.

El pedido pasa por recibido, en preparación, listo y entregado. La pantalla de cocina informa cuándo muestra la comanda por primera vez. El despacho registra la entrega cuando todas las estaciones terminan. Caja puede anular los pedidos sin cobrar con motivo y autor, según RF-14.

## Módulos en el backend

```text
backend/src/
├── compartido/        Unidad de trabajo, errores, contrato, seguridad, salud y canal en tiempo real
└── modulos/
    ├── plataforma/    Registro de negocios, vigencia y sesiones de operador
    ├── catalogo/      Carta pública, caché, temas, administración del catálogo y fotos
    ├── inventario/    Existencias, reservas, ajustes y su historial
    ├── pedidos/       Mesa, pedido por QR, seguimiento, cocina por estaciones y correcciones
    ├── caja/          Turno, cobro, nota de venta y arqueo
    ├── reportes/      Ventas del período, comparación y CSV
    ├── fidelidad/     Cuentas de cliente con Google, historial y clientes del negocio
    └── administracion/  Personal, PIN, sesiones, permisos y mesas
```

Cada módulo tiene `dominio`, `aplicacion`, `infraestructura` y `presentacion`, un `*.modulo.ts` que lo arma y un `index.ts` con lo que otros módulos pueden usar. Pedidos, por ejemplo:

```text
backend/src/modulos/pedidos/
├── dominio/           Mesa, pedido, líneas, comandas e importes
├── aplicacion/        Registrar y consultar el pedido, operar la cocina y corregir pedidos
├── infraestructura/   Repositorios Prisma, firma HMAC y avisos en bitácora y Socket.IO
├── presentacion/      Rutas QR, cocina y correcciones; límite por mesa
├── pedidos.modulo.ts
└── index.ts
```

[Dependencias permitidas](../../02-arquitectura-software/enfoque-aquitectonico.md).

| Paso | Capa | Registro del pedido por QR |
|---|---|---|
| 1 | Presentación | Valida el cuerpo y la clave de idempotencia, resume el token y aplica el límite por mesa. |
| 2 | Aplicación | Resuelve el negocio y abre su unidad de trabajo. Comprueba la mesa y reclama la clave. |
| 3 | Aplicación | Devuelve el intento confirmado si coincide con el contenido. Una huella distinta produce 409. |
| 4 | Dominio | Valida las líneas con la oferta vigente de Catálogo y calcula el importe en céntimos. |
| 5 | Infraestructura | Inventario descuenta con una condición de stock suficiente y ordena las escrituras por existencia. |
| 6 | Infraestructura | Guarda número, pedido, líneas, clave, reserva, movimientos y una comanda por estación en la misma transacción. |
| 7 | Aplicación | Emite el aviso al confirmar. Un fallo del canal se registra en la bitácora y conserva el pedido. |
| 8 | Presentación | Responde 201 para un registro nuevo y 200 para un reintento confirmado. Ambas respuestas incluyen la clave de seguimiento. |

| Ruta | Actor | Respuestas de negocio |
|---|---|---|
| `GET /api/v1/negocios/{subdominio}/carta` | Público | 200, 304, 404 |
| `GET /api/v1/negocios/{subdominio}/mesa` | Comensal con token de mesa | 200, 401, 404 |
| `POST /api/v1/negocios/{subdominio}/pedidos` | Comensal con token de mesa y clave de idempotencia | 200, 201, 400, 401, 404, 409, 422, 429 |
| `GET /api/v1/negocios/{subdominio}/pedidos/{id}` | Comensal con clave de seguimiento | 200, 404 |

Cada sección puede asignarse a una estación. Las que quedan sin asignación van a la estación activa con menor orden. Cada línea de pedido conserva su estación y la foto que tenía el producto al confirmarse. Cambiar una asignación afecta los pedidos nuevos.

## Coordinación de cocina

| Pieza | Responsabilidad |
|---|---|
| `Estacion`, `SeccionEnEstacion` y `PersonalEnEstacion` | Definen el reparto de secciones y qué estaciones ve cada persona de preparación. |
| `Comanda` | Guarda el estado y las horas de creación, primera vista y preparación lista. |
| `AdministrarEstaciones` | Configura el reparto y protege las estaciones en uso. |
| `OperarCocina` | Consulta el tablero, registra el acuse de vista, cambia la preparación y entrega el pedido. |
| `NotificadorSocketIo` | Publica avisos en la sala de la estación después de la confirmación de PostgreSQL. |

| Método y ruta | Acceso | Respuestas específicas |
|---|---|---|
| `GET /estaciones` | Administrador | 200, 401, 403 |
| `POST /estaciones` | Administrador | 201, 401, 403, 409 |
| `PATCH /estaciones/{id}` | Administrador | 200, 401, 403, 404, 409, 422 |
| `GET /cocina` | Administración o preparación | 200, 401, 403 |
| `POST /cocina/vistas` | Administración o preparación | 204, 401, 403 |
| `PUT /cocina/comandas/{id}/estado` | Administración o preparación | 200, 401, 403, 404, 409 |
| `POST /cocina/pedidos/{id}/entrega` | Administración o preparación | 200, 401, 403, 404, 409 |

Las rutas cuelgan de `/api/v1/negocios/{subdominio}`. Los cambios de preparación bloquean primero el pedido y recalculan su estado con todas las comandas. La sesión de preparación solo cambia comandas de sus estaciones activas.

Socket.IO admite el saludo `auth: { subdominio, token }` con la sesión del personal y envía `comanda:nueva` y `comanda:actualizada` a `estacion:<id>`. Ambos avisos contienen `{ comandaId, pedidoId, numero, estado }`. Cada 30 s se revalida la sesión y se ajustan las salas o se cierra la conexión. El canal informa estos cambios con `estaciones:actualizadas` o `sesion:cerrada`. La pantalla relee el tablero con REST al reconectar, recibir avisos o cada 25 s mientras está visible.

[Patrones](patrones-de-diseño.md) · [SOLID](principios-de-diseño.md) · [C4](../../04-modelo-c4/Nivel4-DiagramadeCodigo.md).


## Módulo Administración

`backend/src/modulos/administracion/` concentra el PIN, la sesión y la matriz de operaciones. El dominio expresa qué permite cada rol. Los casos de uso verifican y revocan sesiones dentro del contexto del negocio y los repositorios aplican RLS. La raíz de composición entrega a Pedidos la autenticación y el permiso `configurar-catalogo-y-personal` para las rutas de mesas. La capa de presentación de Pedidos se mantiene independiente de los repositorios de Administración.

Todas las rutas de la tabla cuelgan de `/api/v1/negocios/{subdominio}`. Las respuestas generales de validación, límite de solicitudes y error interno están en el contrato OpenAPI.

| Método y ruta | Acceso | Respuestas específicas |
|---|---|---|
| `GET /acceso` | Público | 200, 404 |
| `POST /sesiones` | PIN | 201, 401, 404, 429 |
| `GET /sesion` | Sesión vigente | 200, 401 |
| `DELETE /sesion` | Sesión vigente | 204, 401 |
| `GET /personal` | Administrador | 200, 401, 403 |
| `POST /personal` | Administrador | 201, 401, 403, 409, 422 |
| `PATCH /personal/{id}` | Administrador | 200, 401, 403, 404, 409 |
| `PUT /personal/{id}/pin` | Administrador | 204, 401, 403, 404, 422 |
| `DELETE /personal/{id}/sesiones` | Administrador | 204, 401, 403, 404 |
| `GET /mesas` | Administrador | 200, 401, 403 |
| `POST /mesas` | Administrador | 201, 401, 403, 409 |
| `PATCH /mesas/{id}` | Administrador | 200, 401, 403, 404, 409 |
| `POST /mesas/{id}/token` | Administrador | 200, 401, 403, 404 |


## Caja y ventas

`backend/src/modulos/caja/` mantiene los turnos, sus movimientos, los cobros y los medios de pago. En una unidad de trabajo, Caja reclama la clave por negocio, bloquea el turno abierto, obtiene los pedidos mediante `CierreDePedidos` en orden de identificador y los marca cobrados. Registra los pagos y reserva el correlativo de la nota en la misma transacción. El arqueo conserva los totales y el efectivo calculado al cerrar. El vuelto queda en la nota y el arqueo suma solo el importe del pago en efectivo.

La nota se lee combinando los datos del cobro y una proyección de las líneas cobradas. El estado posterior de cocina queda fuera de la nota. `CuentasPorCobrar` y `CierreDePedidos` son contratos de aplicación que permiten a Caja consultar y cerrar pedidos sin importar los repositorios de Pedidos.

En Pedidos, `CorregirPedido` toma el mismo bloqueo que la cocina. Persiste el motivo, autor, cantidad retirada y cantidad devuelta. Inventario usa la reserva original para devolver las cantidades de las líneas de comandas pendientes. Las comandas vacías se anulan y el tablero relee las afectadas después del aviso. Cuando todas las líneas quedan vacías, el seguimiento comunica el estado anulado al comensal.

Las rutas cuelgan de `/api/v1/negocios/{subdominio}`.

| Método y ruta | Operación autorizada | Respuestas específicas |
|---|---|---|
| `GET /caja/turno` | Turno y arqueo | 200, 401, 403 |
| `POST /caja/turno` | Turno y arqueo | 201, 401, 403, 409 |
| `POST /caja/turno/movimientos` | Turno y arqueo | 201, 401, 403, 409, 422 |
| `POST /caja/turno/cierre` | Turno y arqueo | 200, 401, 403, 409, 422 |
| `GET /caja/cuentas` | Cobrar y anular | 200, 401, 403 |
| `POST /caja/cobros` | Cobrar y anular | 200, 201, 400, 401, 403, 404, 409, 422 |
| `GET /caja/cobros` | Cobrar y anular | 200, 401, 403 |
| `GET /caja/cobros/{id}` | Cobrar y anular | 200, 401, 403, 404 |
| `POST /pedidos/{id}/anulacion` | Cobrar y anular | 200, 401, 403, 404, 409 |
| `PUT /pedidos/{id}/lineas/{indice}/cantidad` | Cobrar y anular | 200, 401, 403, 404, 409, 422 |

La consulta del turno devuelve `{ turno }`; la propiedad vale `null` cuando la caja está cerrada. El cobro requiere `Idempotency-Key` con un UUID. Los avisos de corrección reutilizan `comanda:actualizada` y la sala de cada estación afectada.

## Administración del catálogo e inventario

En el panel, Carta reúne productos, secciones, sabores, toppings y apariencia. Cada edición se verifica dentro del negocio de la sesión. Las ediciones completas de un producto requieren su versión, conservan los identificadores de los tamaños vigentes y rechazan versiones atrasadas. Los cambios rápidos de disponibilidad y foto usan rutas propias. Catálogo invalida la carta al confirmar sus cambios.

Inventario controla productos y toppings por separado. Desactivar una existencia conserva su historial. Pedidos e Inventario bloquean las mismas filas antes de modificar cantidades y PostgreSQL impide saldos negativos. La clave de cada ajuste y su huella se guardan junto al movimiento. Los conteos, entradas, mermas y devoluciones guardan al operador. Las reservas y devoluciones guardan el número del pedido.

Catálogo consulta las existencias por el puerto de Inventario. Una existencia activa en cero agota el producto correspondiente o cualquier producto que incluya ese topping. El topping opcional agotado queda deshabilitado dentro del producto. Una entrada de stock invalida la carta del negocio tras confirmar.

Los cambios de foto reciben JPEG, PNG o WebP de hasta 8 MB. El adaptador del sprint normaliza la foto a WebP sin metadatos, la publica con caché inmutable y conserva la dirección anterior para los pedidos confirmados.

Las rutas siguientes usan el prefijo `/api/v1/negocios/{subdominio}`. Todas exigen una sesión de personal y la autorización de la operación. El [contrato OpenAPI](../../../backend/openapi/openapi.yaml) define cuerpos, parámetros y respuestas.

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/catalogo` | Configurar catálogo y personal |
| POST | `/catalogo/secciones` | Configurar catálogo y personal |
| PATCH, DELETE | `/catalogo/secciones/{id}` | Configurar catálogo y personal |
| PUT | `/catalogo/secciones/orden` | Configurar catálogo y personal |
| PUT | `/catalogo/secciones/{id}/productos/orden` | Configurar catálogo y personal |
| POST | `/catalogo/productos` | Configurar catálogo y personal |
| PUT, PATCH, DELETE | `/catalogo/productos/{id}` | Configurar catálogo y personal |
| PUT, DELETE | `/catalogo/productos/{id}/foto` | Configurar catálogo y personal |
| POST | `/catalogo/sabores` | Configurar catálogo y personal |
| PATCH, DELETE | `/catalogo/sabores/{id}` | Configurar catálogo y personal |
| PUT, DELETE | `/catalogo/sabores/{id}/foto` | Configurar catálogo y personal |
| POST | `/catalogo/toppings` | Configurar catálogo y personal |
| PATCH, DELETE | `/catalogo/toppings/{id}` | Configurar catálogo y personal |
| PUT | `/catalogo/tema` | Configurar catálogo y personal |
| PUT, DELETE | `/catalogo/tema/foto-de-fondo` | Configurar catálogo y personal |
| GET, POST | `/inventario` | Ajustar stock |
| DELETE | `/inventario/{id}` | Ajustar stock |
| POST | `/inventario/{id}/ajustes` | Ajustar stock |
| GET | `/inventario/{id}/movimientos` | Ajustar stock |

Las fotos publicadas se sirven como archivos estáticos desde `/fotos/negocios/{negocioId}/{tipo}/{id}.webp`.

## Reportes de ventas

`backend/src/modulos/reportes/` no tiene tablas propias. Lee las ventas por los puertos `VentasDelPeriodo`, que implementa Caja, y `ProductosVendidos`, que implementa Pedidos. Ambos se exportan desde el `index.ts` de su módulo. El dominio valida el período y arma el reporte sin importar otros módulos: la aplicación le pasa los medios de pago y el formato de la nota.

- **Período:** fechas locales de Lima, hasta hoy y de un año (366 días) como máximo. La referencia sigue el calendario: hasta 7 días se comparan con la semana anterior, hasta 31 con el mes anterior y más días con el año anterior.
- **Lectura:** una unidad de trabajo de solo lectura bajo RLS. Las consultas agrupan en PostgreSQL y devuelven totales; no cargan cobros uno por uno.
- **Ventas:** solo cobros. Los pedidos anulados se informan aparte y las unidades retiradas no suman.
- **CSV:** una fila por comprobante, con BOM, `\r\n` y celdas que no pueden ejecutarse como fórmula.

| Método | Ruta | Permiso | Respuestas específicas |
|---|---|---|---|
| GET | `/reportes/ventas?desde&hasta` | Consultar reportes | 200, 400, 401, 403, 422 |
| GET | `/reportes/ventas.csv?desde&hasta` | Consultar reportes | 200, 400, 401, 403, 422 |

Las dos rutas responden con `Cache-Control: no-store`. El CSV llega como `attachment; filename=ventas-<subdominio>-<desde>-<hasta>.csv`.

## Fidelidad: cuentas de cliente

`backend/src/modulos/fidelidad/` guarda a los clientes de cada negocio en `clientes` y sus sesiones en `sesiones_de_cliente`, ambas con RLS forzado. Una misma cuenta de Google crea un cliente distinto en cada negocio.

- **Identidad:** el puerto `VerificadorDeIdentidad` tiene dos adaptadores. `VerificadorDeGoogle` comprueba la firma RS256 con las llaves de Google, el emisor, la audiencia (`GOOGLE_CLIENT_ID`), la vigencia y el correo verificado. `VerificadorLocal` acepta cuentas de prueba `@*.test` solo fuera de producción y sin `GOOGLE_CLIENT_ID`.
- **Sesión:** token opaco de 30 días, guardado como resumen SHA-256 y revocable.
- **Pedidos:** el pedido exige nombre y consumo (`mesa` o `llevar`). Con `Sesion-De-Cliente` vigente queda en la cuenta del cliente. Pedidos lee el historial y los indicadores por el contrato `PedidosDeClientes`, y recibe de `app.ts` el puerto `IdentificacionDeClientes`.
- **Frecuente:** tres pedidos no anulados en los últimos 30 días.

| Método | Ruta | Permiso | Respuestas específicas |
|---|---|---|---|
| GET | `/clientes/acceso` | Público | 200, 404 |
| POST | `/clientes/sesion` | Público | 201, 400, 401, 404, 429, 503 |
| GET | `/clientes/sesion` | Sesión de cliente | 200, 401, 404 |
| DELETE | `/clientes/sesion` | Sesión de cliente | 204, 401, 404 |
| GET | `/clientes/sesion/pedidos` | Sesión de cliente | 200, 401, 404 |
| GET | `/clientes?buscar&pagina&tamano` | Consultar clientes por páginas, con resumen y destacados | 200, 400, 401, 403 |

Todas responden con `Cache-Control: no-store`. Google Identity no acepta orígenes con comodín: cada subdominio con cuentas de Google debe registrarse como origen autorizado del cliente OAuth.

## Plataforma

`backend/src/modulos/plataforma/` resuelve los subdominios activos y administra el registro de negocios. Comparte con Fidelidad el verificador de identidad. Cada solicitud protegida comprueba la sesión del operador y su correo en `OPERADORES_DE_PLATAFORMA`. La tabla `sesiones_de_operador` guarda el resumen SHA-256 del token y su vencimiento de 12 horas.

La unidad de trabajo del alta fija el contexto del negocio y crea el registro, el primer administrador y Cocina. Administración y Pedidos escriben sus datos mediante sus propios contratos. La suspensión bloquea la fila del negocio y revoca las sesiones del personal en la misma transacción.

| Método | Ruta | Acceso | Respuestas específicas |
|---|---|---|---|
| GET | `/api/v1/plataforma/acceso` | Público | 200 |
| POST | `/api/v1/plataforma/sesion` | Credencial de identidad | 201, 400, 401, 403, 503 |
| GET | `/api/v1/plataforma/sesion` | Sesión de operador | 200, 401 |
| DELETE | `/api/v1/plataforma/sesion` | Sesión de operador | 204, 401 |
| GET | `/api/v1/plataforma/negocios` | Sesión de operador | 200, 401 |
| POST | `/api/v1/plataforma/negocios` | Sesión de operador | 201, 400, 401, 409, 422 |
| PATCH | `/api/v1/plataforma/negocios/{id}` | Sesión de operador | 200, 400, 401, 404, 422 |

Las siete operaciones usan `Cache-Control: no-store` y declaran las respuestas 429 y 500.
