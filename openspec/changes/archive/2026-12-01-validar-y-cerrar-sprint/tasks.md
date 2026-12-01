# Tasks

## 1. Base del ensayo

- [x] 1.1 Escribir primero «Datos del ensayo preparados» y «Base de desarrollo protegida». Crear `backend/tests/carga/preparar-ensayo.ts` y `npm run ensayo:preparar` con los negocios de la semilla, los tokens de mesa y de sesión por HMAC, el stock de un millón, el turno abierto, el historial en SQL con movimientos de stock y `.ensayo/accesos.json` ignorado por git. Verificar con las pruebas de integración y preparando `venddy_ensayo` con los valores por defecto; registrar cuántos pedidos crea y cuánto tarda.
- [x] 1.2 Escribir primero «Integridad después del ensayo» y «Pedido sin comanda detectado». Crear `integridad.sql` con una consulta por regla y retirar `pedido-comprobar.sql`. Verificar con las pruebas de integración y sobre `venddy_ensayo` recién preparada.

## 2. Ensayo con k6

- [x] 2.1 Escribir primero «Perfil de carga en el pico». Crear `perfil-de-carga.js` con los escalones, los roles, las pausas, los límites de EQ04, `lineaDeTiempo()` y `tasaEsperada()`. Verificar con Jest que 480 usuarios dan entre 24 y 36 solicitudes/s.
- [x] 2.2 Escribir primero «Escalones del ensayo». Crear `escalones.k6.js` con un `ramping-vus` por rol, los pedidos con `ramping-arrival-rate`, la etiqueta dinámica de escalón, la etiqueta de operación, los umbrales sin `abortOnFail` y `handleSummary`. Verificar con Jest y con una corrida `CORTO=1` contra la API local.
- [x] 2.3 Escribir primero «Llegada a cocina medida». Crear `medir-llegada-a-cocina.ts` con `socket.io-client`. Verificar con la prueba de integración sobre el canal de cocina.
- [x] 2.4 Escribir primero «Pico doble con los límites de EQ04», «Quiebre señalado en el resumen», «Ensayo sin quiebre», «Ganancia al duplicar recursos» y «Carta con y sin caché bajo carga». Crear `resumen-del-ensayo.js` y `npm run ensayo:comparar`. Verificar con Jest.
- [x] 2.5 Ampliar `compose.ensayo.yaml` con la base de ensayo, `CPUS_DEL_ENSAYO`, `MEMORIA_DEL_ENSAYO` y `CARTA_TTL_MS`. Crear `medir-contenedor.ts`, `ejecutar-ensayo.sh` y `npm run ensayo`. Verificar con una corrida `CORTO=1` que deja `k6.json`, `contenedor.csv`, `cocina.jsonl`, la integridad aprobada y `resumen.md`.
- [x] 2.6 Ejecutar las corridas `base` (0,5 CPU y 512 MB), `sin-cache` y `un-cpu` (1 CPU y 1 GB) sobre `venddy_ensayo` recién preparada. Verificar que cada una aprueba la integridad, que el resumen trae los seis escalones y que las comparaciones de recursos y de caché salen de `ensayo:comparar`.

## 3. Recorridos con Newman

- [x] 3.1 Agregar `npm run recorridos:api`, que ejecuta Newman con `npx` en versión exacta. Crear la colección y `local.postman_environment.json` con las carpetas «Administración prepara el recorrido por la API», «Comensal pide por la API», «Cocina prepara por la API», «Caja cobra por la API» y «Accesos rechazados por la API». Verificar con dos corridas seguidas contra la API local: la segunda prueba que la primera dejó la carta, el stock y el turno como estaban.
- [x] 3.2 Escribir primero «Colección sin datos fijos» y «Escenario cubierto por la colección de la API». Hacer que el revisor de trazabilidad lea las carpetas de la colección y actualizar la regla de escenarios de `openspec/config.yaml`. Verificar con las pruebas de arquitectura.

## 4. Base de datos y caché

- [x] 4.1 Escribir primero «Consultas de la API con índice» y «Consulta sin índice detectada». Capturar las consultas de los recorridos con sus parámetros y revisarlas con `EXPLAIN` y `enable_seqscan = off` sobre un negocio con volumen. Si falta un índice, agregarlo en el cambio de esquema `indices_de_consulta`. Verificar con las pruebas de integración.
- [x] 4.2 Medir con `EXPLAIN (ANALYZE, BUFFERS)` y el rol de aplicación las consultas principales sobre `venddy_ensayo` y escribir `base-de-datos-y-cache.md`. Verificar que cada índice cita su consulta, su tiempo y sus búferes, y que el documento cubre transacciones, bloqueos, RLS, pool, cambios de esquema y la caché medida con y sin ella.

## 5. CI y cobertura

- [x] 5.1 Escribir primero «Umbral de cobertura del frontend». Agregar el umbral, el reporte `json-summary` y `npm run test:cobertura` en el frontend. Verificar que aprueba con la cobertura actual.
- [x] 5.2 Actualizar las pruebas de «Frontend verificado» y «Recorridos de la carta verificados» y escribir primero «Cobertura visible en cada ejecución». Cambiar `ci.yml`: cobertura del frontend con artefacto, resumen de cobertura de ambos con `.github/scripts/resumen-de-cobertura.mjs`, y Newman con su reporte `junit` en el trabajo de recorridos. Verificar con las pruebas de arquitectura.

## 6. Documentación y cierre

- [x] 6.1 Reescribir `patrones-de-diseño.md` y `principios-de-diseño.md` con el código y las pruebas del backend, y actualizar el árbol de módulos de `diseño-interno-de-modulos.md`. Verificar que cada archivo y cada prueba citados existen.
- [x] 6.2 Agregar a `07-decisiones-arquitectonicas.md` la tabla de cada ADR con su código, sus escenarios y su medición. Verificar sus enlaces.
- [x] 6.3 Escribir `09-prueba-observada.md` con la tarea, la consigna, el cronómetro, el SUS en español y la tabla de resultados por completar.
- [x] 6.4 Actualizar `08-escenarios-atributos-calidad.md`: «Cómo se mide», la sección del avance 9 con las tres corridas, Newman y las consultas, y la tabla final de EQ01 a EQ13 con fecha, entorno y commit. Verificar que cada estado cita su evidencia y que los «no cumple» quedan tal cual.
- [x] 6.5 Agregar al `README.md` los comandos de Newman, del ensayo, de Playwright, de Lighthouse y de cobertura. Verificar ejecutándolos tal como están escritos.
- [x] 6.6 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva y ejecutar `openspec validate --all --strict`, `npm run verificar` en backend y frontend, `npm run recorridos:api`, `npm run e2e` y `npm run lighthouse`. Verificar que todo queda en verde.
- [x] 6.7 Dejar en `fuera-del-repo/sprint-02/avance-9/` la descripción del PR de cierre hacia `main`, con las evidencias. El usuario abre el PR y comprueba que Actions queda en verde; hasta entonces, EQ10 figura como parcial.
