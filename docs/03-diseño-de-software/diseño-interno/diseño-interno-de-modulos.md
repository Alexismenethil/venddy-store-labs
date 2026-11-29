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

El pedido pasa por recibido, en preparación, listo y entregado; en la demostración solo se cancela desde recibido y no devuelve stock. La anulación completa es RF-14.

## Módulos en el backend

```text
backend/src/modulos/
├── catalogo/          Oferta vigente de los productos de la carta
├── inventario/
│   ├── aplicacion/    Contrato de reserva de existencias
│   ├── infraestructura/  Descuento, reserva y movimientos en Prisma
│   └── index.ts       Contrato que usa Pedidos
└── pedidos/
    ├── dominio/       Mesa, pedido, líneas e importes
    ├── aplicacion/    Verificar mesa, registrar y consultar pedido
    ├── infraestructura/  Repositorios Prisma, firma HMAC y aviso en bitácora
    ├── presentacion/  Rutas QR y límite por mesa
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
| 6 | Infraestructura | Guarda número, pedido, líneas, clave, reserva y movimientos en la misma transacción. |
| 7 | Aplicación | Emite el aviso al confirmar. Un fallo del canal se registra en la bitácora y conserva el pedido. |
| 8 | Presentación | Responde 201 para un registro nuevo y 200 para un reintento confirmado. Ambas respuestas incluyen la clave de seguimiento. |

| Ruta | Actor | Respuestas de negocio |
|---|---|---|
| `GET /api/v1/negocios/{subdominio}/carta` | Público | 200, 304, 404 |
| `GET /api/v1/negocios/{subdominio}/mesa` | Comensal con token de mesa | 200, 401, 404 |
| `POST /api/v1/negocios/{subdominio}/pedidos` | Comensal con token de mesa y clave de idempotencia | 200, 201, 400, 401, 404, 409, 422, 429 |
| `GET /api/v1/negocios/{subdominio}/pedidos/{id}` | Comensal con clave de seguimiento | 200, 404 |

Las comandas y los cambios de preparación se incorporan en el avance 6. El cobro y la anulación quedan para el avance 7.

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
