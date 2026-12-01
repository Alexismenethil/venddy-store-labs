# Design

## Context

Con el avance 8, la iteración 1 está completa: carta, pedido por QR, cocina, caja, catálogo y stock, con 34 capacidades y 318 escenarios trazados. Lo que ya existe para el cierre:
- **k6:**
  - `backend/tests/carga/carta.k6.js` midió la carta a 32 consultas/s, con y sin caché;
  - `pedido.k6.js` midió la confirmación y los mil reintentos;
  - `compose.ensayo.yaml` sube el límite por IP;
  - ambos usan la API en Docker con 0,5 CPU y 512 MB.
- **Lighthouse y Playwright** corren en el trabajo `recorridos` del CI.
- **Jest:**
  - el backend exige 80 % de cobertura y la publica como artefacto;
  - el frontend tiene 82 % en líneas y 80 % en ramas, pero ningún umbral.
- **Trazabilidad:** `revisor-de-trazabilidad.ts` busca el nombre de cada escenario en las pruebas de Jest y Playwright.
- **Perfil de carga del Sprint 1:**
  - 20 negocios de 15 mesas al 80 %, con 2 teléfonos por mesa: unos 480 comensales;
  - en el pico: carta 16/s, seguimiento 10/s, cocina y caja 2/s, 8 pedidos/min y 24 cambios de estado/min;
  - en total, unas 30 solicitudes/s; el ensayo usa el doble.
- **Base local:** `venddy_propietario` es superusuario y omite RLS. `venddy_app` pasa por las políticas.
- **Socket.IO:** la cocina recibe `comanda:nueva` en la sala de su estación y se autentica con `{ subdominio, token }`.

Lo que falta:
- una base con el volumen del perfil;
- un ensayo que suba por escalones;
- medir la llegada a cocina bajo carga;
- Newman;
- revisar los planes de las consultas;
- la cobertura del frontend;
- la documentación de cierre.

`main` sigue en el Sprint 1, así que Actions nunca corrió sobre este código.

## Goals / Non-Goals

**Goals:**
- Medir la API con el perfil de carga y por encima de él, hasta 2 000 usuarios virtuales, y encontrar su punto de quiebre con 0,5 CPU y 512 MB.
- Que cada límite de EQ04 tenga un valor medido, con fecha, entorno y commit, o un «no cumple» explicado.
- Probar la API desde fuera con una colección que sirva también en el Sprint 3.
- Que una prueba impida volver a una consulta sin índice.
- Dejar la documentación igual al código: base de datos, caché, patrones, SOLID, ADR y estado de EQ01 a EQ13.

**Non-Goals:**
- Ejecutar el ensayo en el CI: dura unos 45 min y necesita los límites de Docker de una máquina conocida.
- Medir planes gratuitos de la nube.
- Cambiar el comportamiento del producto. Solo se agrega un índice si la revisión de consultas lo exige.
- Realizar la prueba observada con personas.

## Decisions

### 1. Base de ensayo con el volumen del perfil

`backend/tests/carga/preparar-ensayo.ts` se ejecuta con `npm run ensayo:preparar`:
- **Destino:**
  - lee `DATABASE_URL_ENSAYO_PROPIETARIO`;
  - exige un host local y un nombre que termine en `_ensayo` o `_pruebas`, y si no se cumple termina sin conectarse;
  - crea la base si no existe y aplica el esquema con `prisma migrate deploy`.
- **Negocios:**
  - reutiliza `sembrarNegocio` de la semilla con 20 negocios, `ensayo-01` a `ensayo-20`;
  - los pares copian la carta de Café Alameda y los impares la de Dulce Portal, con su tipo y sus estaciones;
  - cada negocio recibe 15 mesas, personal con PIN ficticios fijos y un turno abierto.
- **Tokens de mesa:** salen de `HMAC-SHA256('venddy-ensayo', subdominio:mesa)` en base64url. Son ficticios, reproducibles y distintos de los de la demostración.
- **Stock:**
  - un producto por negocio queda con stock controlado de 1 000 000 de unidades, para que el ensayo pase por la reserva y su bloqueo de fila;
  - los demás productos no tienen control de stock.
- **Historial:**
  - 30 días con unos 120 pedidos por negocio y día, unos 72 000 en total;
  - cada pedido tiene de una a tres líneas, comandas por estación y estado `entregado`;
  - está cobrado en efectivo en el turno cerrado de su día, con su nota;
  - se genera en SQL con `generate_series`, una transacción por negocio y los contadores al día;
  - corre como propietario, que en local omite RLS, y fija igual `app.negocio_id` para respetar las mismas políticas que en un servidor gestionado.
- **Salida:** `backend/tests/carga/.ensayo/accesos.json` con subdominios, tokens y PIN. La carpeta `.ensayo/` se ignora en git.
- **Pruebas:** reciben opciones para dos negocios, tres mesas y un día.

Alternativas descartadas:
- **Solo los dos negocios de la demostración:** la caché tendría dos entradas y RLS no vería la distribución del perfil.
- **Historial creado por la API:** 72 000 pedidos tardarían horas.
- **Un volcado binario en el repositorio:** es opaco y no se puede revisar.

### 2. Plan de usuarios compartido por k6 y Jest

`backend/tests/carga/perfil-de-carga.js` no importa k6. Lo usan el guion y las pruebas, y exporta:
- `ESCALONES`: 120, 240, 480, 960, 1 500 y 2 000, con 30 s de subida y 120 s sostenidos;
- `ROLES`: la proporción de cada rol de usuario virtual y sus pausas;
- `LIMITES`: los de EQ04;
- `lineaDeTiempo()`: el inicio y el fin de cada tramo;
- `tasaEsperada(usuarios)`: las solicitudes por segundo de cada operación.

| Rol | Parte de los usuarios | Ciclo |
|---|---|---|
| Comensal que mira la carta | 40 % | `GET /carta` y pausa de 10 a 14 s |
| Comensal que sigue su pedido | 52 % | `GET /pedidos/{id}` y pausa de 25 s ± 2 s |
| Cocina | 4 % | `GET /cocina` y, si hay comandas, avanza una; pausa de 25 s |
| Caja | 4 % | `GET /caja/cuentas` y, si una mesa tiene todo entregado, la cobra; pausa de 25 s |

- **Pedidos:** no son un rol. Llegan con `ramping-arrival-rate` a 8 por minuto en 480 usuarios, en proporción a cada escalón.
- **Cada pedido:**
  - usa una mesa al azar de un negocio al azar;
  - lleva una clave de idempotencia nueva;
  - en uno de cada cuatro pedidos incluye el producto con stock controlado.
- **Seguidores:** siguen pedidos que `setup()` confirma al inicio, dos por negocio, con su clave de seguimiento.
- **Prueba de la tasa:** con 480 usuarios da carta 16/s, seguimiento 10/s y cocina y caja unas 2/s, unas 28 solicitudes/s en total. «Perfil de carga en el pico» la calcula con `tasaEsperada` y la corrida real la confirma en el resumen.

### 3. Escalones, etiquetas y umbrales en k6

`escalones.k6.js` declara:
- un escenario `ramping-vus` por rol, con etapas calculadas de `ESCALONES` y de la proporción del rol;
- un escenario `ramping-arrival-rate` para los pedidos.

Las etiquetas:
- cada usuario fija `exec.vu.metrics.tags.escalon` según `lineaDeTiempo()` y el tiempo transcurrido de la corrida;
- durante una subida la etiqueta vale `subida` y no cuenta para ningún escalón;
- cada solicitud lleva `operacion`: carta, seguimiento, confirmar, cocina, avance, caja o cobro.

Umbrales:
- son los de `LIMITES`, en p95 y en tasa de errores, para cada escalón y operación;
- ninguno usa `abortOnFail`, así que un escalón que falla no detiene los siguientes;
- k6 termina con el código 99 y el resumen lo informa como «no cumple»;
- las estadísticas por escalón existen porque cada umbral crea su submétrica;
- `dropped_iterations` queda visible para los pedidos.

`handleSummary` escribe el JSON crudo de k6 en `.ensayo/<corrida>/k6.json`. Solo `CORTO=1` acorta los tramos a 5 s y 10 s, para el ensayo de humo.

Alternativa descartada: un escenario por escalón y por rol. Serían 24 escenarios, con arranques bruscos en cada cambio.

### 4. Medidores de la corrida

- **`medir-contenedor.sh`:**
  - toma `docker stats --no-stream` de la API cada 2 s;
  - escribe la hora, la CPU y la memoria en `contenedor.csv`;
  - no instala agentes en la imagen de la API.
- **`medir-llegada-a-cocina.ts`:**
  - inicia sesión como preparación en cada negocio del archivo de accesos;
  - se conecta con `socket.io-client` y escucha `comanda:nueva`;
  - por cada comanda guarda `Date.now() - Date.parse(creadaEn)` y la hora de llegada en `cocina.jsonl`;
  - el reloj de Docker Desktop y el del anfitrión difieren en milisegundos, frente a un límite de 2 s;
  - un aviso perdido no cuenta como llegada. La relectura ya la cubre EQ12.

### 5. Resumen, quiebre y comparación

`resumen-del-ensayo.js` tiene funciones puras que prueba Jest:
- **`armarResumen(k6, contenedor, cocina, lineaDeTiempo)`:**
  - asigna cada muestra al tramo sostenido que la contiene;
  - calcula por escalón las solicitudes/s, el p95 por operación, el porcentaje de errores, el p95 de llegada a cocina y la CPU y la memoria máximas;
  - marca cada límite como «cumple» o «no cumple» con su valor;
  - señala el primer escalón que incumple, o ninguno.
- **`compararResumenes(a, b)`:** muestra por escalón las diferencias y los dos puntos de quiebre.

`npm run ensayo:comparar <a> <b>` imprime la comparación en Markdown para copiarla en `08-escenarios-atributos-calidad.md`.

### 6. Integridad en SQL

`integridad.sql` se ejecuta con `psql -v ON_ERROR_STOP=1` como propietario. Cada regla es una consulta con nombre que debe devolver cero filas:
- `pedido-con-varias-claves`;
- `pedido-sin-comanda`;
- `reserva-incompleta`;
- `existencia-negativa`;
- `numero-de-pedido-repetido`;
- `numero-de-nota-repetido`;
- `clave-pendiente`.

Si una devuelve filas, el guion muestra la regla y falla con `\if`. Reemplaza a `pedido-comprobar.sql`, cuya regla de stock queda incluida. La prueba de integración la ejecuta con `psql` del contenedor sobre la base de pruebas.

### 7. Orquestación con `npm run ensayo`

`ejecutar-ensayo.sh` recibe un nombre de corrida y hace, en orden:
1. Levanta la API con `compose.yaml` y `compose.ensayo.yaml`:
   - `DATABASE_URL` apunta a `venddy_ensayo`;
   - `CPUS_DEL_ENSAYO` y `MEMORIA_DEL_ENSAYO` valen por defecto 0,5 y 512M;
   - `CARTA_TTL_MS` se puede cambiar;
   - solo `LIMITE_POR_MINUTO` sube, porque todos los usuarios comparten una IP;
   - el nivel de bitácora y el límite por mesa son los de producción.
2. Espera `/salud/listo` y calienta una carta por negocio.
3. Inicia los dos medidores, ejecuta k6 y detiene los medidores.
4. Ejecuta `integridad.sql`.
5. Arma `resumen.json` y `resumen.md` en `.ensayo/<corrida>/`.

Las tres corridas del cierre son `base`, `sin-cache` y `un-cpu`.

### 8. Newman

- **Archivos:**
  - `backend/tests/api/venddy.postman_collection.json` en formato Postman v2.1, que se puede importar en Postman;
  - `local.postman_environment.json` con `apiUrl`, `subdominio`, `subdominioAjeno` y los PIN ficticios de la semilla.
- **`npm run recorridos:api`:**
  - ejecuta `newman run` con los reportes `cli` y `junit`;
  - el reporte se escribe en `tests/api/resultados/`, ignorado por git;
  - `newman` es una dependencia de desarrollo con versión exacta.
- **Carpetas:**
  - una por escenario, en el orden del recorrido;
  - las variables de colección pasan entre carpetas la mesa, el token, el pedido, la clave de seguimiento y las sesiones;
  - ninguna variable se escribe en el archivo.
- **Turno de caja:**
  - si no hay uno abierto, la carpeta lo abre con S/ 0.00;
  - si lo abrió, lo cierra con su arqueo al terminar.
- **Limpieza:** el producto creado se elimina y la mesa se desactiva.
- **Producto ajeno:** el producto de Dulce Portal sale de su carta pública. La colección no conoce ids fijos.
- **Trazabilidad:** `leerNombresDePruebas` también lee los nombres de las carpetas de primer nivel de `*.postman_collection.json`.
- **`openspec/config.yaml`:** su regla de escenarios acepta Jest, Playwright o Newman.

Alternativa descartada: repetir en Jest los recorridos de punta a punta. Jest ya prueba cada caso de uso con la app en memoria. Newman prueba el proceso real por HTTP y se puede apuntar a otra URL sin cambiar código.

### 9. Revisión de consultas con `EXPLAIN (GENERIC_PLAN)`

`tests/integracion/consultas-de-la-base.test.ts`:
- **Captura:**
  - crea la app de prueba con un cliente Prisma que emite `query`;
  - ejecuta los recorridos de pedido, cocina, caja, catálogo y stock;
  - guarda cada `SELECT`, `UPDATE` y `DELETE` distinto.
- **Revisión:**
  - en una transacción de `venddy_app` fija `app.negocio_id`, `SET LOCAL enable_seqscan = off` y ejecuta `EXPLAIN (GENERIC_PLAN, FORMAT JSON)`;
  - `GENERIC_PLAN`, de PostgreSQL 16 en adelante, acepta los parámetros `$n` sin valores;
  - con los recorridos secuenciales apagados, un `Seq Scan` solo aparece si ningún índice sirve.
- **Resultado:** la prueba recorre el plan y falla con la tabla y el texto de cada `Seq Scan` sobre una tabla con `negocio_id` o sobre `sesiones`.
- **Excepciones:** se listan en la prueba con su motivo, por ejemplo tablas de configuración con una fila por negocio.

Si aparece una consulta sin índice:
- se agrega el índice en el cambio de esquema `indices_de_consulta`;
- se mide su plan en la base de ensayo antes y después.

Alternativa descartada: escribir a mano las consultas que se revisan. Se alejarían del SQL que genera Prisma.

### 10. CI y cobertura

- **Frontend:**
  - `jest.config.js` exige 80 % de líneas, sentencias y ramas;
  - no exige funciones, porque v8 cuenta cada manejador en línea de JSX como función y hoy las funciones están en 59 %;
  - `npm run test:cobertura` reemplaza a `npm test` en el trabajo del frontend.
- **Resumen de cobertura:**
  - backend y frontend agregan el reporte `json-summary`;
  - `.github/scripts/resumen-de-cobertura.mjs` escribe una tabla en `$GITHUB_STEP_SUMMARY`;
  - la cobertura del frontend también se publica como artefacto.
- **Trabajo `recorridos`:**
  - pasa a llamarse «Recorridos (Newman, Playwright y Lighthouse)»;
  - ejecuta `npm run recorridos:api` antes de Playwright;
  - publica el reporte `junit` si falla.

### 11. Documentación de cierre

- **`docs/03-diseño-de-software/diseño-interno/base-de-datos-y-cache.md`:**
  - esquema por módulo y dueño de cada tabla (ADR-007);
  - restricciones;
  - transacciones y concurrencia: unidad de trabajo, `FOR UPDATE` en orden, reclamo con `ON CONFLICT`, bloqueos consultivos y versión;
  - RLS y roles;
  - índices, cada uno con la consulta que sirve y su `EXPLAIN (ANALYZE, BUFFERS)` en la base de ensayo;
  - pool y plazos;
  - cambios de esquema;
  - caché: Decorator, 20 s, una sola lectura, invalidación después de confirmar y `ETag`, con la medición con y sin caché.
- **`patrones-de-diseño.md` y `principios-de-diseño.md`:** cada patrón y principio con su archivo y la prueba que lo muestra:
  - Repository, Adapter, Unit of Work, Decorator, Observer y la composición en `app.ts`;
  - no se declaran patrones sin un problema que los justifique.
- **`diseño-interno-de-modulos.md`:** el árbol de módulos actual.
- **`07-decisiones-arquitectonicas.md`:** una tabla con cada ADR, su código, sus escenarios y su medición.
- **`08-escenarios-atributos-calidad.md`:**
  - «Cómo se mide» al día;
  - la sección del avance 9;
  - una tabla final de EQ01 a EQ13 con «cumple», «no cumple», «parcial» o «Sprint 3», cada uno con su evidencia.
- **`docs/01-analisis-de-sistema/09-prueba-observada.md`:** la tarea, la consigna, el cronómetro, el SUS en español y la tabla de resultados.
- **`README.md`:** los comandos de Newman, del ensayo, de Playwright, de Lighthouse y de cobertura.

## Risks / Trade-offs

- **El anfitrión comparte CPU entre k6, PostgreSQL y la API** → Solo la API tiene límites. La sección de resultados declara la máquina y la carga de k6, y la comparación con 1 CPU usa el mismo anfitrión.
- **Pausas aleatorias** → La semilla del generador queda fija por corrida y se informa la tasa real de cada escalón.
- **El historial en SQL puede violar una restricción nueva en el futuro** → La prueba «Datos del ensayo preparados» falla en el CI de pruebas en cuanto una restricción cambie.
- **`EXPLAIN (GENERIC_PLAN)` no muestra tiempos** → Los tiempos salen de `EXPLAIN (ANALYZE, BUFFERS)` en la base de ensayo, documentados aparte.
- **Newman deja datos en la base local** → Cada corrida crea su mesa y su producto con un sufijo único y los retira. Los pedidos cobrados quedan, como en Playwright.
- **Un «no cumple» con 0,5 CPU** → Se informa tal cual con el escalón y el límite. La comparación con 1 CPU dice si el límite lo pone la CPU.

## Migration Plan

1. **Sin cambios de esquema**, salvo que la revisión de consultas pida un índice (`indices_de_consulta`).
2. **Dependencias:** `newman` con versión exacta en el backend. k6 sigue instalado en el anfitrión y no entra en `package.json`.
3. **Git:** se ignoran `backend/tests/carga/.ensayo/` y `backend/tests/api/resultados/`.
4. **Base de ensayo:** `venddy_ensayo` se crea en el PostgreSQL local de `compose.yaml` y se puede borrar sin afectar `venddy` ni `venddy_pruebas`.
5. **Cierre:**
   - el usuario abre el PR hacia `main`;
   - Actions debe quedar en verde antes de archivar;
   - el CI ejecuta Newman, la cobertura del frontend y la trazabilidad nueva.
