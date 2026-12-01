# Proposal

## Why

Los avances 0 a 8 dejaron la iteración 1 funcionando y medida por partes. Falta el cierre que pide el Sprint 2:
- **Actividad 5, base de datos y caché:** las transacciones, los bloqueos, RLS, los índices, el pool y la caché están en el código y en cada `design.md`, pero no hay un análisis único con planes `EXPLAIN` sobre datos con volumen.
- **Actividad 6, SOLID y patrones:** `patrones-de-diseño.md` y `principios-de-diseño.md` describen el demo del Sprint 1 y dicen «propuesto» donde hoy hay código y pruebas.
- **Actividad 7, Jest y CI:** el backend publica su cobertura y el frontend no. GitHub Actions nunca corrió sobre el código del Sprint 2, porque `main` sigue en el Sprint 1.
- **Actividad 8, pruebas de calidad:**
  - k6 solo midió la carta a 32 consultas/s y la confirmación de pedidos;
  - falta subir por escalones hasta 2 000 usuarios virtuales (EQ04 y EQ11) y medir la llegada a cocina (EQ04);
  - faltan los recorridos con Newman.
- **EQ01 a EQ13:** `08-escenarios-atributos-calidad.md` marca «Por validar» escenarios que ya tienen pruebas, como EQ10. Tampoco resume qué cumple, qué no y qué pasa al Sprint 3.
- **Criterio de la docente:** la implementación respeta los ADR y las pruebas lo demuestran. Falta la tabla que une cada ADR con su código y sus escenarios.

## What Changes

- **Ensayo de carga por escalones con k6:**
  - una base de ensayo con 20 negocios de 15 mesas, personal, carta y 30 días de pedidos cobrados, según el perfil de carga del Sprint 1;
  - usuarios virtuales que actúan como comensales o como personal, con pausas entre acciones; con 480 usuarios producen unas 30 solicitudes/s, el pico del perfil;
  - escalones de 120, 240, 480, 960, 1 500 y 2 000 usuarios, con la API a 0,5 CPU y 512 MB;
  - límites de EQ04 en el pico doble (960 usuarios):
    - p95 de carta ≤ 500 ms, de confirmación ≤ 1 s y de llegada a cocina ≤ 2 s;
    - errores < 1 % y memoria < 512 MB;
    - un «no cumple» se informa sin detener el ensayo;
  - un resumen por escalón que señala el punto de quiebre;
  - la comparación con 1 CPU y 1 GB (EQ11) y sin caché (ADR-003);
  - una comprobación de integridad en SQL al terminar.
- **Recorridos de la API con Newman:**
  - una colección versionada con los recorridos de la administración, el comensal, la cocina y la caja, y con los accesos rechazados;
  - la misma colección corre en local, en el CI y, en el Sprint 3, contra la URL pública.
- **Consultas con índice:** una prueba revisa el plan de las consultas que la API envía a PostgreSQL y falla si alguna recorre una tabla completa o, en una tabla que crece, todos los datos de un negocio.
- **CI:**
  - Newman en el trabajo de recorridos;
  - cobertura del frontend con un mínimo de 80 % en líneas, sentencias y ramas;
  - la cobertura de ambos visible en el resumen de cada ejecución.
- **Documentación de cierre:**
  - análisis de base de datos y caché con los planes `EXPLAIN (ANALYZE, BUFFERS)` de la base de ensayo;
  - patrones y SOLID con el código y las pruebas que los muestran;
  - cada ADR con su código y sus escenarios;
  - estado final de EQ01 a EQ13 con fecha, entorno y commit;
  - README con los comandos del ensayo y de Newman;
  - guía de la prueba observada de EQ13.

## Capabilities

### New Capabilities

- `ensayo-de-carga`: datos del ensayo, usuarios del perfil, escalones hasta 2 000 usuarios, límites de EQ04, punto de quiebre, comparaciones, llegada a cocina e integridad.
- `recorridos-de-la-api`: colección de Newman con los recorridos de cada actor y los accesos rechazados.
- `consultas-de-la-base`: revisión del plan de las consultas que envía la API.

### Modified Capabilities

- `integracion-continua`: Newman en los recorridos, cobertura del frontend y escenarios cubiertos por la colección.

## Impact

- **Backend:**
  - `tests/carga/`: preparación del ensayo, plan de usuarios, guion de escalones, medidores, resumen, comparación e integridad;
  - `tests/api/`: colección y entorno de Newman;
  - `tests/integracion/consultas-de-la-base.test.ts`;
  - el revisor de trazabilidad también lee la colección de Newman;
  - scripts `ensayo:preparar`, `ensayo`, `ensayo:comparar` y `recorridos:api`; Newman se ejecuta con `npx` en versión exacta, como OpenSpec;
  - `src/` no cambia, salvo que la revisión de consultas encuentre una sin índice. En ese caso, el índice va en el cambio de esquema `indices_de_consulta`.
- **Frontend:** umbral de cobertura en `jest.config.js`, sin cambios de pantallas.
- **CI:** `.github/workflows/ci.yml`.
- **OpenSpec:** `openspec/config.yaml` acepta una carpeta de Newman como prueba de un escenario.
- **Documentación:**
  - nuevo `docs/03-diseño-de-software/diseño-interno/base-de-datos-y-cache.md`;
  - `patrones-de-diseño.md`, `principios-de-diseño.md` y `diseño-interno-de-modulos.md`;
  - `07-decisiones-arquitectonicas.md` y `08-escenarios-atributos-calidad.md`;
  - `README.md` y la guía de la prueba observada.
- **Trazabilidad:** EQ01 a EQ05 y EQ09 a EQ13; AC03, AC04, AC07, AC10 y AC11; DA01, DA02 y DA06; RC07; ADR-001 a ADR-007.
- **Fuera de alcance:**
  - EQ06, EQ07, EQ08 y la alerta de EQ09: necesitan la URL pública y se resuelven en el Sprint 3;
  - el «reporte ≤ 3 s» de EQ04: los reportes (RF-10) son de la iteración 2;
  - el ensayo contra planes gratuitos en la nube: corre en local, con los límites de Docker;
  - la prueba observada con cinco personas: la guía queda lista, el equipo la realiza y su resultado se registra cuando ocurra;
  - funciones nuevas del producto.
