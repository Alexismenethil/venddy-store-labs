# Design

## Decisions

### 1. La carta espera en el navegador
- **Primer intento:** el servidor pide la carta con el plazo de 5 s de siempre. `leer-carta.ts` y `cliente-http.ts` no cambian.
- **Piezas:**
  - `frontend/src/app/carta/[subdominio]/carta-despertando.tsx`: componente de cliente `CartaDespertando`, con `ESPERA_MAXIMA_MS = 90_000` y `PAUSA_MS = 3_000`;
  - `page.tsx`: `ContenidoDeCarta` devuelve `<CartaDespertando />` cuando `leerCarta` responde `no-disponible`;
  - `carta-no-disponible.tsx`: `alReintentar` pasa a ser obligatorio y se quita el formulario GET, porque `error.tsx` y `CartaDespertando` siempre lo pasan.
- **Espera:** `CartaDespertando` consulta `new URL('/salud/en-vivo', API_PUBLICA)` con `cache: 'no-store'`. Cada intento espera la respuesta dentro del límite de 90 s; si falla o no es `ok`, se repite a los 3 s. La API ya admite el origen de cada subdominio (CORS comprobado en producción el 2026-12-11).
- **Recarga:** cuando la API responde, `router.refresh()` corre dentro de `useTransition` una sola vez y conserva el estado del componente. Un `useRef` marca que hubo recarga, y un efecto sobre `isPending` muestra `CartaNoDisponible` si la transición termina con el componente todavía montado. Si llega la carta, el componente se desmonta y ese efecto no corre.
- **Corte:** un `AbortController` cancela la consulta y la pausa al desmontar y al vencer los 90 s; solo el vencimiento muestra el aviso. «Reintentar» limpia la marca de recarga y empieza otra espera.
- **Pantalla:** sigue la guía visual de la carta con la composición del aviso: `main` con `aria-busy`, rótulo «Un momento», título «Despertando la carta…» en la tipografía de display, filete con `latido` (respeta el movimiento reducido) y un párrafo `role="status"`: «Se abrirá sola; puede tardar hasta un minuto.»
- **Título:** `generateMetadata` sigue con «Carta no disponible» y `noindex`; la recarga lo actualiza.
- **Pruebas:** Jest con temporizadores falsos. El `useRouter` simulado devuelve siempre el mismo objeto, como Next, porque el efecto depende de `router`. jsdom no trae `fetch`: la prueba asigna `globalThis.fetch` y lo restaura.
- **Descartado:**
  - alargar a 60 s el plazo del servidor: el visitante mira el esqueleto sin explicación y la función de Vercel queda ocupada;
  - repetir `router.refresh()` cada pocos segundos: cada intento pide la carta a la base;
  - guardar la carta en la caché de la web: mostraría precios y disponibilidad más viejos que los 20 s de ADR-003.

### 2. Llamada programada en horario de atención
- **Confirmación:** el 2026-12-11 el usuario eligió este horario en lugar de las 24 h o de no llamar a la API.
- **Flujo:** `.github/workflows/api-despierta.yml`, con el nombre «API despierta · Venddy Store»:
  - `schedule` con el cron `'5-55/10 0-3,12-23 * * *'` y `workflow_dispatch`;
  - `permissions: {}`, sin `actions/checkout`, `timeout-minutes: 5`;
  - un paso: `curl --fail --silent --show-error --max-time 100 --retry 1 --retry-all-errors --retry-delay 10 https://venddy-store-labs-api.onrender.com/salud/en-vivo`.
- **Ruta:** `GET /salud/en-vivo` no consulta la base ni abre conexiones, y el pool cierra las inactivas a los 30 s.
- **Horario:** minutos 5, 15, …, 55 de las 12:00 a las 3:59 UTC, es decir de 7:05 a 22:55 en Lima (UTC−5, sin horario de verano). Render duerme la API a los 15 minutos sin tráfico, así que queda despierta hasta cerca de las 23:10. El minuto 0, cuando GitHub tiene más carga, queda libre.
- **Consumo:** unas 16 h al día, cerca de 500 h al mes de las 750 gratuitas del espacio de Render, que comparten otros servicios gratuitos. Las 24 h serían 744 h, y si se agotan las horas, Render suspende todos los servicios gratuitos del espacio hasta el mes siguiente.
- **Fallas:** un `curl` fallido deja la ejecución en rojo y GitHub avisa; ningún paso tolera fallas.
- **Huecos:** GitHub puede retrasar las ejecuciones programadas y, en un repositorio público, desactiva el flujo tras 60 días sin actividad. Fuera de horario o en esos huecos, la carta espera con «Despertando la carta…».
- **Prueba:** `backend/tests/arquitectura/api-despierta.test.ts` lee el flujo con `yaml`, expande el cron y comprueba los minutos 5 a 55 cada 10, las horas de Lima de 7 a 22 y una sola URL.
- **Descartado:** un plan pagado de Render, que no duerme pero tiene costo mensual (RC09), y un monitor externo, que suma otra cuenta que mantener.
