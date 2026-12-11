# Proposal

## Why

La API está en el plan gratuito de Render, que la duerme tras 15 minutos sin tráfico; el 2026-12-11 tardó 36 s en despertar. La web corta la carta a los 5 s, así que la primera visita después de una pausa veía «No pudimos cargar la carta» (RF-01, HU01). AC07 y EQ07 piden recuperarse en 5 minutos o menos, y RC05 asume una sola instancia sin alta disponibilidad.

## What Changes

- **Carta que espera a la API:** si la carta no carga, la página muestra «Despertando la carta…» y consulta `GET /salud/en-vivo` desde el navegador hasta 90 s. Cuando la API responde, recarga la carta una sola vez. Solo si la API no despierta, o si la carta sigue sin cargar, muestra el aviso con «Reintentar».
- **API despierta en horario de atención:** un flujo programado de GitHub Actions consulta `GET /salud/en-vivo` cada 10 minutos de 7:00 a 23:00, hora de Lima. Esa ruta no lee la base.

## Capabilities

### Modified Capabilities

- `carta-web`: la carta espera a que la API despierte antes de mostrar el aviso.
- `operacion-del-servicio`: llamada programada que mantiene la API despierta en horario de atención.

## Impact

- **Frontend:** `frontend/src/app/carta/[subdominio]/` con `carta-despertando.tsx` nuevo y cambios en `page.tsx` y `carta-no-disponible.tsx`.
- **GitHub Actions:** `.github/workflows/api-despierta.yml` nuevo.
- **Pruebas:** `frontend/tests/carta/estado-de-carta.test.tsx` y `backend/tests/arquitectura/api-despierta.test.ts` nuevo.
- **Render:** unas 500 h al mes de las 750 gratuitas del espacio, que comparten otros servicios gratuitos (RC09).
- **Fuera de alcance:** un plan pagado de Render, que no duerme, queda para cuando haya operación comercial (RC06, RC09).
