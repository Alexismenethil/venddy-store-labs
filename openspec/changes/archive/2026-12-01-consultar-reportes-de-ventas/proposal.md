# Proposal

## Why

Venddy ya registra cada pedido, cobro, anulación y arqueo, pero el administrador no tiene dónde verlos juntos. Para saber cuánto vendió debe sumar notas de venta o revisar la base. Este avance cubre:
- **RF-10 / HU10:** consultar y exportar reportes autorizados por intervalo. El rango, el negocio y los importes deben coincidir con las operaciones guardadas.
- **EQ04 / AC04:** el «reporte ≤ 3 s» que el avance 9 dejó pendiente, medido con k6 sobre la base de ensayo de 72 000 pedidos.
- **AC01 / EQ01 y AC02 / EQ02:** cada negocio ve solo sus ventas, y solo quien tiene `consultar-reportes`, que la matriz reserva al administrador.
- **ADR-001 y ADR-007:** Reportes es parte del módulo «fidelidad y reportes» del Sprint 1. Lee las ventas por los contratos de Caja y de Pedidos, sin escribir sus tablas.

RF-10 estaba planificado para la iteración 2. Se adelanta porque la iteración 1 ya produce los datos que el reporte necesita.

## What Changes

- **API de reportes:**
  - ventas cobradas de un rango de fechas locales (America/Lima), con comprobantes, ticket promedio y unidades;
  - comparación con la referencia: el mismo día de la semana anterior si se consulta un día, o el período anterior de igual duración;
  - ventas por día y por hora, montos por medio de pago, productos más vendidos y pedidos anulados aparte;
  - turnos de caja del período con su arqueo;
  - exportación en CSV con un comprobante por fila, cuyos totales cuadran con el resumen;
  - rango de hasta 92 días, con permiso y aislamiento por negocio.
- **Contratos de lectura:** Caja expone `VentasDelPeriodo` y Pedidos expone `ProductosVendidos`. Reportes los combina.
- **Índices:** cobros y turnos por fecha, y pedidos cobrados y anulados por fecha, para que el reporte no recorra el historial del negocio.
- **Web del administrador:**
  - vista Reportes con períodos de un toque;
  - una cifra principal comparada con su referencia y una franja de indicadores;
  - gráfico de ventas con su tabla, medios de pago, productos y caja;
  - descarga del CSV.
- **Calidad:**
  - k6 mide el reporte de 30 días bajo carga;
  - la revisión de consultas suma el recorrido de reportes.

## Capabilities

### New Capabilities

- `reportes-de-ventas`: reporte por rango, comparación, series, medios de pago, productos, anulados, caja, exportación, rango válido y permisos.
- `reportes-web`: vista Reportes del administrador.

### Modified Capabilities

- `personal-web`: el panel del administrador suma Reportes.
- `consultas-de-la-base`: la revisión de planes incluye el recorrido de reportes.
- `ensayo-de-carga`: el reporte de 30 días se mide bajo carga contra el límite de EQ04.

## Impact

- **Backend:**
  - módulo nuevo `reportes`: dominio del período y del reporte, el caso de uso `ConsultarReporteDeVentas`, el CSV y las rutas;
  - `caja` y `pedidos` exportan sus contratos de lectura desde `index.ts`;
  - cambio de esquema `reportes_de_ventas`, solo con índices;
  - `openapi.yaml`: dos operaciones y el problema `rango-no-valido`.
- **Frontend:** `src/componentes/reportes/`, `src/lib/api-de-reportes.ts` y Reportes en el panel.
- **Pruebas:**
  - Jest con el dominio del período, el reporte y el CSV;
  - integración con PostgreSQL para importes, comparación, anulados, caja, permisos y aislamiento;
  - Playwright: reporte del día y su descarga;
  - k6: `reportes.k6.js`.
- **Documentación:**
  - el módulo Reportes y sus rutas en `diseño-interno-de-modulos.md`;
  - la medición en `08-escenarios-atributos-calidad.md` y los planes en `base-de-datos-y-cache.md`.
- **Trazabilidad:** RF-10 y HU10; AC01, AC02 y AC04; EQ01, EQ02 y EQ04; DA02; ADR-001, ADR-005 y ADR-007.
- **Fuera de alcance:**
  - Excel y PDF: el CSV abre en cualquier hoja de cálculo y no agrega dependencias;
  - reportes de varias sucursales: el producto aún no tiene sucursales;
  - fidelidad (RF-12), planes (RF-11) y alertas de stock mínimo;
  - reportes programados por correo.
