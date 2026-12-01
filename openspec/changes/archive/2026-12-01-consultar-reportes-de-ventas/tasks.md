# Tasks

## 1. Esquema y contrato

- [x] 1.1 Crear el cambio de esquema `reportes_de_ventas` con los índices de cobros, turnos, pedidos cobrados y pedidos anulados. Verificar que se aplica sobre `venddy_ensayo` y que «Tablas de negocio con RLS forzado» sigue en verde.
- [x] 1.2 Agregar a `openapi.yaml` las dos operaciones de reportes, `ReporteDeVentas` y el problema `rango-no-valido`, y regenerar los tipos del frontend. Verificar con las pruebas de contrato.

## 2. Reportes en la API

- [x] 2.1 Crear en `reportes/dominio` el período, el armado del reporte y el CSV. Verificar con pruebas unitarias de referencias, días en cero, variaciones, celdas con comillas y fórmulas.
- [x] 2.2 Crear `VentasDelPeriodoPrisma` en `caja` y `ProductosVendidosPrisma` en `pedidos`, y exportarlos desde su `index.ts`. Verificar con la revisión de arquitectura.
- [x] 2.3 Escribir primero los escenarios de `reportes-de-ventas`. Crear `ConsultarReporteDeVentas`, el módulo, sus rutas con `exigirPermiso('consultar-reportes')` y el armado en `app.ts`. Verificar con las pruebas de integración.

## 3. Web del administrador

- [x] 3.1 Agregar `src/lib/api-de-reportes.ts`. Verificar en `tests/lib/` la ruta, la sesión y la descarga del CSV.
- [x] 3.2 Escribir primero los escenarios de `reportes-web` en Jest. Crear la vista Reportes según la guía visual. Verificar con `npm test` y en el navegador a 390 y 1280 px, con Océano y Carbón.
- [x] 3.3 Actualizar «Panel según el rol» y sumar Reportes al panel. Verificar con `npm test`.
- [x] 3.4 Escribir «Reporte del día desde la web» en Playwright. Verificar con `npm run e2e`.

## 4. Calidad y cierre

- [x] 4.1 Sumar el recorrido de reportes a «Consultas de la API con índice». Verificar que ninguna consulta queda marcada.
- [x] 4.2 Escribir primero «Umbrales del ensayo de reportes». Crear `reportes.k6.js` y `npm run ensayo:reportes`, ejecutarlo sobre `venddy_ensayo` y medir con `EXPLAIN (ANALYZE, BUFFERS)` el reporte de 30 días. Verificar que el p95 queda en 3 s o menos, o registrar el resultado tal cual.
- [x] 4.3 Documentar el módulo Reportes y sus rutas en `diseño-interno-de-modulos.md`, y la medición en `08-escenarios-atributos-calidad.md` y `base-de-datos-y-cache.md`. Verificar que la tabla de rutas coincide con `openapi.yaml`.
- [x] 4.4 Subir el mínimo de «Escenarios del repositorio cubiertos» y ejecutar `openspec validate --all --strict`, `npm run verificar` en backend y frontend, `npm run recorridos:api`, `npm run e2e` y `npm run lighthouse`. Verificar que todo queda en verde.
