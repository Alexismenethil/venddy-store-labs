# Proposal

## Why

Desde el avance 6 el pedido llega a la cocina y se entrega, pero nadie lo cobra, y un pedido equivocado no se puede anular. Este avance agrega la caja:
- **RF-07 / HU07:** turno, edición autorizada, cobros con uno o varios medios de pago, arqueo y cierre. Los medios suman el importe cobrado, se validan permisos y se conservan movimientos y diferencias.
- **RF-08 / HU08:** una nota de venta interna asociada al cobro, que se entrega y se reimprime, sin validación SUNAT (RC12).
- **RF-14 / HU14:** anular un pedido con devolución de stock, sin descuadrar stock ni caja. Solo roles autorizados; stock y pedido cambian en una transacción, con motivo y autor.
- **AC03 / EQ03:** 0 cobros duplicados en 1 000 reintentos y 0 cambios parciales.
- **AC02 / EQ02:** la matriz ya define «cobrar y anular» y «turno y arqueo» para caja y administración.
- **ADR-004, ADR-007 y DA02:** Caja, Pedidos e Inventario escriben cada uno sus tablas dentro de la misma unidad de trabajo. En el C4, Caja cierra el pedido cobrado por un contrato público.

## What Changes

- **Turno de caja:**
  - un solo turno abierto por negocio, con su fondo inicial;
  - ingresos y retiros de efectivo con concepto y autor;
  - resumen en vivo: cobros, total por medio y efectivo esperado;
  - cierre con arqueo: efectivo contado y diferencia, con una observación obligatoria si no cuadra.
- **Cuentas por mesa:** los pedidos sin cobrar ni anular, agrupados por mesa con su total.
- **Cobro:**
  - uno o varios pedidos de la misma mesa;
  - uno o varios medios (efectivo, Yape, Plin, tarjeta o transferencia) que suman exactamente el total;
  - vuelto del efectivo;
  - si el total cambió desde que la caja lo vio, se rechaza;
  - clave de idempotencia;
  - los pedidos quedan cobrados en la misma transacción.
- **Nota de venta interna:**
  - número correlativo por negocio (`NV-000001`), líneas, pagos, vuelto y cajero;
  - leyenda de documento interno sin validez tributaria;
  - reimpresión desde los cobros del turno.
- **Anulación y retiro de unidades**, que son la edición autorizada:
  - solo pedidos sin cobrar, con motivo y autor;
  - vuelve al stock lo que la cocina no marcó listo; lo ya preparado no;
  - las comandas vaciadas se anulan y la cocina recibe el aviso;
  - quitar todas las unidades anula el pedido;
  - el comensal ve «Anulado».
- **Web de la caja**, según la guía visual:
  - cuentas y detalle;
  - hoja de cobro con medio único o mixto y vuelto;
  - nota imprimible en 80 mm;
  - turno con apertura, movimientos y cierre con arqueo;
  - relectura cada 25 s.

## Capabilities

### New Capabilities

- `turno-de-caja`: apertura, movimientos de efectivo, resumen y cierre con arqueo.
- `cobro-de-cuentas`: cuentas por mesa y cobro idempotente con uno o varios medios.
- `nota-de-venta`: nota interna correlativa de cada cobro y su reimpresión.
- `anulacion-de-pedidos`: anulación y retiro de unidades con devolución de stock, motivo y autor.
- `caja-web`: vista Caja con turno, cuentas, cobro, nota, anulación y retiro.

### Modified Capabilities

- `personal-web`: el panel suma Caja; el rol de caja entra directo a ella.
- `preparacion-del-pedido`: las comandas anuladas salen del tablero y no cuentan para el estado del pedido.
- `avisos-en-tiempo-real`: aviso de la comanda anulada o cambiada por un retiro.
- `cocina-web`: aviso «No lo prepares» al anularse una comanda.
- `seguimiento-del-pedido`: «Mis pedidos» muestra el pedido anulado.

## Impact

- **Backend:**
  - módulo nuevo `modulos/caja`, el «Caja y ventas» de la arquitectura;
  - `pedidos` suma la anulación, el retiro de unidades y los contratos que usa Caja: cuentas por cobrar y cierre del pedido cobrado;
  - `inventario` suma la devolución a su contrato;
  - esquema: cambio `caja_y_anulaciones` con 7 tablas nuevas con RLS forzado, el cobro y la anulación en `pedidos`, las unidades retiradas en cada línea, la comanda `anulada` y el origen de cada movimiento de existencia;
  - `openapi.yaml`: 10 rutas y 12 problemas nuevos.
- **Frontend:** `src/componentes/caja/`, `src/lib/api-de-caja.ts`, la nota en 80 mm para imprimir, el estado «Anulado» en «Mis pedidos» y el aviso en la cocina.
- **Pruebas:**
  - Jest con pagos, arqueo y número de nota;
  - integración con PostgreSQL para el cobro mixto, 1 000 reintentos, el cierre concurrente y la anulación con stock;
  - Playwright para el cobro mixto con su nota.
- **Documentación:**
  - módulo Caja en `docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md`;
  - EQ03 del cobro en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- **Trazabilidad:** RF-07, RF-08, RF-14; HU07, HU08, HU14; AC02, AC03; EQ01, EQ02, EQ03; DA02; RC07, RC12; ADR-004 y ADR-007.
- **Fuera de alcance:**
  - devolver el dinero de un pedido cobrado: un pedido cobrado no se anula ni se edita;
  - descuentos, propinas y agregar productos desde la caja: se agrega con un pedido nuevo;
  - varias cajas abiertas a la vez en un negocio;
  - avisos en tiempo real para la caja, que relee cada 25 s;
  - catálogo e inventario (avance 8), fidelidad (RF-12), reportes (RF-10) y facturación electrónica SUNAT (RC12).
