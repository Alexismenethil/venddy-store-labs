# Tasks

## 1. Carta que espera a la API

- [x] 1.1 Escribir primero «API sin respuesta», «API que despierta», «API que no despierta» y «avisa si la carta sigue sin cargar después de recargarla» en `frontend/tests/carta/estado-de-carta.test.tsx`. Después, agregar `CartaDespertando` y ajustar `page.tsx` y `carta-no-disponible.tsx` en `frontend/src/app/carta/[subdominio]/` según la decisión 1. Verificar con `npx jest tests/carta/estado-de-carta.test.tsx` en `frontend`.
- [x] 1.2 Compilar la web con `NEXT_PUBLIC_API_URL` apuntando a una API local detenida, porque el navegador consulta ahí `GET /salud/en-vivo`. Abrir la carta de `dulce-portal`, comprobar «Despertando la carta…» y arrancar la API antes de 90 s. Verificar que la carta aparece sola, sin «No pudimos cargar la carta».

## 2. API despierta en horario de atención

- [x] 2.1 Escribir primero «Llamada programada a la API» en `backend/tests/arquitectura/api-despierta.test.ts`. Después, agregar `.github/workflows/api-despierta.yml` según la decisión 2. Verificar con `npx jest --selectProjects arquitectura` en `backend`.

## 3. Cierre

- [x] 3.1 Ejecutar `npm run verificar` en `frontend`. Verificar que tipos, Biome, Jest y la compilación quedan en verde.
- [x] 3.2 Ejecutar `openspec validate --all --strict`. Verificar que aprueba.
- [ ] 3.3 Después de subir a `main`, lanzar «API despierta · Venddy Store» desde Actions con `workflow_dispatch`. Verificar que la ejecución termina en verde.
