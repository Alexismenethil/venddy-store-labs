# Proposal

## Why

Desde el avance 3 el comensal ve la carta de su negocio, pero todavía no puede pedir. Las historias que faltan:
- **HU03 / RF-03:** pedir desde el código QR de su mesa sin instalar nada.
- **HU04 / RF-04:** recibir total y disponibilidad confirmados por el servidor.
- **HU05 / RF-05:** reintentar sin duplicar el pedido cuando la red falla.
- **HU13 / RF-13:** ver el estado de su pedido sin crear una cuenta.

El avance cierra EQ03 en PostgreSQL (0 duplicados en 1 000 reintentos, 0 stock negativo, 0 cambios parciales), con pedido y reserva en una sola transacción entre módulos (ADR-004 y ADR-007). También mide el p95 de confirmar de EQ04 (≤ 1 s).

## What Changes

- **Mesa por QR:** cada mesa tiene un token opaco, y la base guarda solo su resumen SHA-256.
  - El QR abre la carta con `#mesa=<token>`. El fragmento no viaja a ningún servidor ni queda en una bitácora.
  - Un token desconocido o regenerado responde 401 con `mesa-no-valida`.
- **Registrar pedido:** `POST /api/v1/negocios/{subdominio}/pedidos` con `Authorization: Bearer <token de mesa>` e `Idempotency-Key`. La API:
  - relee precios y disponibilidad del catálogo y calcula el total; el cuerpo no admite precios;
  - reserva el stock de productos y toppings que lo controlan en la misma transacción; un rechazo no reserva nada;
  - reconoce la clave durante 24 h por negocio: mismo contenido devuelve el mismo pedido (200) y otro contenido, 409;
  - limita los pedidos por minuto de cada mesa;
  - avisa el pedido después de confirmar. Por ahora el aviso va a la bitácora; el avance 6 lo lleva a cocina.
- **Seguimiento:** `GET /api/v1/negocios/{subdominio}/pedidos/{id}` con una clave de seguimiento derivada con HMAC, que no se guarda.
- **Inventario mínimo:** existencias por producto o topping, una reserva por pedido y sus movimientos.
- **Carta web:**
  - la hoja de producto permite elegir tamaño, sabores, extras, cantidad y mensaje, y muestra el total con «Agregar al pedido»;
  - la barra «Ver mi pedido» abre la hoja «Tu pedido» para revisarlo y enviarlo;
  - el envío reintenta con la misma clave;
  - «Mis pedidos» muestra el estado y lo recupera al recargar o reconectar.
- **Medición:** 1 000 reintentos concurrentes sobre PostgreSQL y k6 para confirmar y seguir pedidos.

## Capabilities

### New Capabilities

- `pedido-por-qr`: mesa por token, pedido con precios del servidor, reserva de stock, idempotencia, límite por mesa y aviso después de confirmar.
- `seguimiento-del-pedido`: estado del pedido con su clave de seguimiento y «Mis pedidos» en la web.
- `pedido-web`: mesa desde el QR, pedido de la pestaña y envío con reintento seguro.

### Modified Capabilities

- `carta-web`: la hoja de producto pasa de solo lectura a elegir opciones y agregar al pedido.
- `operacion-del-servicio`: en producción, la configuración exige el secreto de seguimiento.

## Impact

- **Backend:**
  - módulo nuevo `modulos/pedidos`: mesas, pedidos, idempotencia y seguimiento;
  - módulo nuevo `modulos/inventario`: existencias, reservas y movimientos;
  - `modulos/catalogo` expone la oferta vigente por su `index.ts`;
  - `compartido`: contrato `UnidadDeTrabajo` y su adaptador Prisma;
  - esquema: 8 tablas nuevas con RLS forzado; la semilla agrega mesas y existencias;
  - `openapi.yaml`: 3 rutas, sus esquemas y 5 problemas nuevos;
  - configuración: `SECRETO_DE_SEGUIMIENTO` y `PEDIDOS_POR_MINUTO_POR_MESA`.
- **Frontend:** `src/componentes/pedido/`, la hoja de producto y `NEXT_PUBLIC_API_URL`.
- **Pruebas:**
  - integración con PostgreSQL, incluidos 1 000 reintentos y la última unidad disputada;
  - Jest y Playwright para la web;
  - k6 en `backend/tests/carga/pedido.k6.js`.
- **Documentación:**
  - rutas y pasos de Pedidos en `docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md`;
  - EQ03 y el p95 de confirmar de EQ04 en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- **Trazabilidad:** RF-03, RF-04, RF-05, RF-09 (reserva), RF-13; HU03, HU04, HU05, HU13; AC03, AC04, AC09; EQ03, EQ04; RC03, RC04, RC05, RC07; ADR-004, ADR-005 y ADR-007.
- **Fuera de alcance:**
  - administrar mesas, regenerar tokens e imprimir los QR (avance 5, con el acceso del personal);
  - comandas por estación, cambios de estado y avisos en tiempo real con Socket.IO (avance 6);
  - cobro, y anulación con devolución de stock (avance 7, RF-14);
  - ajustes de stock, y carta que marca agotado por stock (avance 8);
  - promociones (iteración 2);
  - clave de servicio entre la web y la API (Sprint 3).
