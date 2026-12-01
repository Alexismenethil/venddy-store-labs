# Design

## Context

Después del avance 9, la API guarda todo lo que un reporte de ventas necesita:
- **Caja:** `cobros` con número de nota, mesa, cajero, total y vuelto; `pagos_de_cobro` con cada medio; `turnos_de_caja` con su arqueo congelado.
- **Pedidos:** `pedidos` con `cobrado_en`, `anulado_en` y total; `lineas_de_pedido` con producto, precio, cantidad y unidades retiradas.
- **Administración:** la operación `consultar-reportes` ya existe en la matriz y solo la tiene el administrador.
- **Unidad de trabajo:** en modo lectura abre `REPEATABLE READ` y `READ ONLY`, así que dos consultas del mismo reporte ven la misma foto de la base.

El Sprint 1 ubica los reportes en el módulo «fidelidad y reportes». EQ04 pide un p95 de 3 s o menos para el reporte, y el avance 9 lo dejó pendiente porque no existía.

## Goals / Non-Goals

**Goals:**
- Que el administrador sepa cuánto vendió, contra qué compararlo, cuándo, con qué medios, qué productos y cómo cerró la caja, sin salir del panel.
- Que el CSV y la pantalla den los mismos importes que las operaciones guardadas.
- Que el reporte de 30 días cumpla EQ04 en la base de ensayo.

**Non-Goals:**
- Excel o PDF, sucursales, reportes programados y métricas de fidelidad.
- Cambiar cómo se cobra o se anula.

## Decisions

### 1. Módulo Reportes que lee por contratos

| Capa | Pieza |
|---|---|
| `reportes/dominio` | `periodo.ts`: validar el rango, calcular la referencia y listar los días. `reporte.ts`: armar el reporte, rellenar días y horas en cero, ticket promedio y variaciones. `csv.ts`: celdas seguras y filas. |
| `reportes/aplicacion` | `ConsultarReporteDeVentas` y los puertos `VentasDelPeriodo` y `ProductosVendidos`. |
| `reportes/presentacion` | `reportes.rutas.ts` con `exigirPermiso('consultar-reportes')`. |
| `caja` | `VentasDelPeriodoPrisma`, exportado desde `index.ts`: totales por día y hora, medios, turnos y comprobantes. |
| `pedidos` | `ProductosVendidosPrisma`, exportado desde `index.ts`: productos y unidades de los pedidos cobrados, y anulados. |

- **Armado:** `app.ts` crea Reportes después de Caja y Pedidos y le pasa los dos contratos.
- **Una sola foto:** el caso de uso abre una unidad de trabajo de solo lectura y llama a los dos contratos con la misma transacción.
- **Pedidos no lee `cobros`:** filtra por su propio `cobrado_en`, que se escribe en la misma transacción que el cobro.

Alternativa descartada: que Reportes lea las tablas de Caja y Pedidos con SQL propio. Sería más corto, pero acoplaría Reportes a columnas que no le pertenecen y saltaría los contratos de ADR-007.

### 2. Fechas locales y referencia

- El rango llega como `AAAA-MM-DD` y se interpreta en `America/Lima`. PostgreSQL convierte los límites con `(fecha::timestamp AT TIME ZONE 'America/Lima')` y agrupa por `(creado_en AT TIME ZONE 'America/Lima')::date` y por su hora.
- **Validación en el dominio:** `desde ≤ hasta`, `hasta ≤ hoy` en Lima y un máximo de 92 días, o 422 `rango-no-valido`. `hoy` llega como dependencia, para probarlo sin depender del reloj.
- **Referencia:**
  - un día se compara con el mismo día de la semana anterior, porque un martes se compara con otro martes;
  - varios días se comparan con el bloque inmediatamente anterior de igual duración.
- **Variación:** `(actual − referencia) / referencia`. Si la referencia es 0, queda `null` y la web dice que no hay con qué comparar.

### 3. Consultas e índices

| Consulta | Dueño | Índice |
|---|---|---|
| Cobros del rango por día y hora, y comprobantes | Caja | nuevo `cobros (negocio_id, creado_en)` |
| Pagos por medio | Caja | `pagos_de_cobro` por su clave `(negocio_id, cobro_id, medio)` desde los cobros del rango |
| Turnos abiertos en el rango | Caja | nuevo `turnos_de_caja (negocio_id, abierto_en)` |
| Productos y unidades cobradas | Pedidos | nuevo parcial `pedidos (negocio_id, cobrado_en) WHERE cobrado_en IS NOT NULL` y la clave de `lineas_de_pedido` |
| Anulados del rango | Pedidos | nuevo parcial `pedidos (negocio_id, anulado_en) WHERE anulado_en IS NOT NULL` |

- **Agregación en PostgreSQL:** las sumas y conteos se calculan en la base, que devuelve decenas de filas aunque el rango tenga miles de cobros.
- **Importe de un anulado:** sale de sus líneas, `precio × cantidad`, porque la anulación retira las unidades.
- **Cambio de esquema `reportes_de_ventas`:** solo crea índices.
- **Revisión de planes:** «Consultas de la API con índice» suma el recorrido de reportes, así que un reporte que recorra el historial del negocio hace fallar la suite.

### 4. Contrato y CSV

- `GET /reportes/ventas` responde `ReporteDeVentas` con:
  - `desde`, `hasta` y `zonaHoraria`;
  - `resumen` y `referencia`;
  - `porDia`, `porHora` y `mediosDePago`;
  - `productos`, `anulados` y `turnos`.
- `GET /reportes/ventas.csv` responde `text/csv; charset=utf-8`:
  - con BOM, para que una hoja de cálculo reconozca los acentos;
  - con `Content-Disposition: attachment; filename=ventas-<subdominio>-<desde>-<hasta>.csv`, sin comillas porque el nombre solo lleva letras, cifras y guiones.
- **Columnas:** `fecha`, `hora`, `nota`, `mesa`, `cajero`, `total`, `efectivo`, `yape`, `plin`, `tarjeta`, `transferencia` y `vuelto`, con importes en soles y punto decimal.
- **Celdas seguras:**
  - una celda con coma, comillas o salto de línea va entre comillas;
  - una que empieza con `=`, `+`, `-`, `@`, tabulación o retorno lleva un apóstrofo delante, para que la hoja no la ejecute como fórmula.
- **Caché:** ambas respuestas llevan `Cache-Control: no-store`, como el resto del panel.

### 5. Vista Reportes según la guía visual

`src/componentes/reportes/`:
- **`reportes-del-negocio.tsx`:** encabezado con «Reportes», el negocio y «Ventas cobradas, sin pedidos anulados»; acciones «Descargar CSV» y «Actualizar».
- **`periodos.tsx`:** cápsula con Hoy, Ayer, 7 días, 30 días y Este mes, más un rango propio con dos fechas. En el teléfono las opciones van en una rejilla de tres por dos.
- **`cifra-principal.tsx`:** las ventas en la tipografía de títulos, con la variación y «vs. S/ x».
- **`indicadores.tsx`:** franja de comprobantes, ticket promedio, unidades y hora pico, en celdas separadas por hilos.
- **`grafico-de-ventas.tsx`:** barras en SVG por día, o por hora si el período es un día. Lleva nombre accesible y una tabla equivalente oculta a la vista. La barra que más vendió se destaca con su monto; cada barra se recorre con el puntero o con las flechas y muestra su ficha.
- **`medios-de-pago.tsx`, `productos-vendidos.tsx` y `caja-del-periodo.tsx`:**
  - los cinco medios con su parte, ranking con barra proporcional y turnos con su arqueo;
  - los turnos van del más reciente al más antiguo, con un resumen y los siete primeros a la vista;
  - un faltante va en el color de advertencia, con texto y no solo color.
- **Mientras carga:** el reporte anterior queda con `aria-busy` y opacidad reducida, y la primera carga muestra un esqueleto.
- **Estado vacío:** «Todavía no hay ventas hoy» o «No hubo ventas en este período», con lo vendido en la referencia si lo hubo.
- **Importes:** el panel separa los miles con coma, como se escriben en Perú: S/ 24,774.00.
- **Cliente:** `lib/api-de-reportes.ts` pide el JSON y el CSV con la sesión; la descarga crea un enlace temporal con el `Blob`.
- **Panel:** Reportes va después de Stock en el panel del administrador.

### 6. Medición

- **`backend/tests/carga/reportes.k6.js`:**
  - pide el reporte de los últimos 30 días de un negocio al azar de la base de ensayo, a 1 consulta/s durante 2 min;
  - usa la sesión de administración del archivo de accesos;
  - umbrales: p95 de 3 s o menos y errores bajo 1 %.
- **`npm run ensayo:reportes`:**
  - levanta la API con los límites del ensayo, calienta y ejecuta el guion;
  - deja el resumen en `.ensayo/reportes/`.
- **Planes:** `EXPLAIN (ANALYZE, BUFFERS)` de las consultas del reporte de 30 días sobre `venddy_ensayo` va a `base-de-datos-y-cache.md`.

### 7. Pruebas

- **Jest:**
  - dominio del período, armado y CSV;
  - integración de cada escenario de la API sobre negocios de prueba con cobros, pagos, anulaciones y turnos;
  - la vista con la API simulada.
- **Playwright:** «Reporte del día desde la web» cobra en Café Alameda por la API, abre Reportes y descarga el CSV.

## Risks / Trade-offs

- **America/Lima fija:** el producto opera en Perú y Lima no tiene horario de verano. Si llegan negocios de otras zonas, la zona pasa a ser un dato del negocio.
- **Rango de 92 días:** un año completo pide resúmenes precalculados, que no se justifican todavía.
- **CSV sin formato:** una hoja de cálculo lo abre, pero sin estilos. Excel y PDF quedan fuera para no sumar dependencias.

## Migration Plan

1. **Cambio de esquema `reportes_de_ventas`:** solo índices, sin bloquear escrituras largas en el volumen actual.
2. **Sin cambios en la semilla:** los recorridos crean sus propios cobros.
3. **Reversión:** el código puede volver al avance 9 sin borrar los índices.
