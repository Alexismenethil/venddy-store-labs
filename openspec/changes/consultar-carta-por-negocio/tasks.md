# Tasks

## 1. Persistencia con Prisma

- [ ] 1.1 Instalar `prisma`, `@prisma/client` y `@prisma/adapter-pg` en 7.10.1 exactos. Crear `prisma.config.ts` con `DATABASE_URL_PROPIETARIO`, el esquema por módulos en `prisma/esquema/` y el generador `prisma-client` (CommonJS) con salida en `src/generated/prisma/`. Verificar que `npm ci` genera el cliente sin credenciales de base de datos y que `npm run typecheck` pasa.
- [ ] 1.2 Crear `compartido/infraestructura/prisma.ts` (cliente sobre el pool existente) y `contexto-de-negocio.ts` (`enNegocio`), y componerlos en `servidor.ts`. Verificar que las pruebas existentes de arranque, salud y cierre siguen en verde.
- [ ] 1.3 Agregar el `globalSetup` que valida ambas URLs de pruebas y aplica las migraciones a `venddy_pruebas` con el propietario de pruebas. Agregar `DATABASE_URL_PROPIETARIO` y `CARTA_TTL_MS` a `.env.example`. Verificar `npm run test:integracion` desde una base vacía, con datos independientes por suite.
- [ ] 1.4 Ajustar el Dockerfile:
  - generar el cliente antes de compilar;
  - instalar las dependencias de producción sin scripts.

  Verificar `docker build` y que `/salud/listo` responde 200 con `docker compose up --build -d`.

## 2. Esquema y aislamiento por negocio

- [ ] 2.1 Escribir el cambio de esquema de plataforma y catálogo: tablas, claves foráneas compuestas con `negocio_id`, índices de orden, `uuidv7()`, `CHECK` de importes y tipos enumerados del tema. Limitar a lectura los permisos de `venddy_app` sobre `negocios` y verificarlo después de `prisma migrate deploy` sobre una base vacía.
- [ ] 2.2 Agregar al cambio de esquema RLS habilitado y forzado, con la política por negocio, en cada tabla con `negocio_id`. Pruebas en verde con el rol `venddy_app`:
  - «Tablas de negocio con RLS forzado»;
  - «Consulta sin contexto de negocio»;
  - «Acceso cruzado rechazado».

## 3. Negocio por subdominio

- [ ] 3.1 Crear el módulo `plataforma`:
  - dominio `Negocio` y `Subdominio`;
  - `BuscarNegocioPorSubdominioCasoUso`, que solo devuelve negocios activos;
  - repositorio Prisma, composición e `index.ts`.

  Pruebas de unidad del formato del subdominio y del caso de uso en verde, y revisión de arquitectura sin violaciones.

## 4. Carta pública

- [ ] 4.1 Agregar a `openapi.yaml` la ruta `/api/v1/negocios/{subdominio}/carta` con sus respuestas 200, 304, 400, 404, 429 y 500. Actualizar la ruta de carta en el diseño interno del Sprint 1. Agregar los esquemas:
  - `CartaPublica` y `SeccionDeCarta`;
  - `ProductoDeCarta`, `TamanoDeProducto`, `SaborDeProducto` y `ToppingDeProducto`.

  Prueba «Contrato legible por máquinas» actualizada y prueba «Subdominio con formato inválido» en verde.
- [ ] 4.2 Crear en `catalogo/dominio/carta/` los `DatosDeCarta`, `armarCarta` y el contrato `RepositorioDeCarta`, y `ConsultarCartaCasoUso` con el tema guardado y el 404 `negocio-no-encontrado`. Pruebas en verde:
  - «Precio desde un tamaño disponible» y «Producto agotado en la carta»;
  - «Tema guardado en la carta» y «Negocio sin tema guardado».
- [ ] 4.3 Crear `repositorio-de-carta.prisma.ts`, que lee en una transacción `REPEATABLE READ` de solo lectura con el contexto del negocio, y `carta.rutas.ts`, y componer ambos módulos en `app.ts`. Pruebas de integración en verde, con respuestas validadas contra el contrato:
  - «Subdominio registrado», «Subdominio inexistente» y «Negocio suspendido»;
  - «Secciones y productos en orden» y «Sabores y toppings del producto»;
  - «Contenido oculto fuera de la carta» y «Carta sin datos de otro negocio».
- [ ] 4.4 Crear `carta-en-cache.ts` con TTL de hasta 20 s, una lectura de catálogo para solicitudes simultáneas y límite de 1 000 negocios. Descartar fallos y resultados pendientes invalidados. Responder con ETag y `Cache-Control: no-cache`. Pruebas en verde:
  - «Consulta repetida desde la caché» y «Cambio visible en 20 segundos»;
  - «Invalidación por negocio» y «Consultas simultáneas sin caché».
  - «Carta revalidada con ETag».
- [ ] 4.5 Regenerar `frontend/src/lib/tipos-api.ts` con `npm run tipos:api` y verificar `npm run verificar` del frontend en verde.

## 5. Semilla de demostración

- [ ] 5.1 Crear `prisma/semilla.ts` y el script `npm run semilla`. Debe sembrar los negocios `dulce-portal` y `cafe-alameda` con:
  - sus temas y sus secciones;
  - tamaños, sabores y toppings;
  - un producto agotado y otro sin foto.

  Agregar a `frontend/public/demo/productos/` las fotos de demostración que falten. Verificar que la semilla conserva los identificadores al repetirse, que rechaza colisiones con otros negocios y que ambas cartas responden 200 en local.
- [ ] 5.2 Documentar en el README cómo aplicar el esquema, sembrar y consultar la carta. Verificar los comandos documentados partiendo de una base vacía.

## 6. Medición de calidad

- [ ] 6.1 Crear `tests/carga/carta.k6.js` con 32 consultas por segundo durante 2 minutos entre los negocios de la semilla, un p95 de 500 ms o menos, menos de 1 % de errores y cero iteraciones descartadas. Prueba «Umbrales de la prueba de carga» en verde.
- [ ] 6.2 Ejecutar k6 contra el entorno aislado de ensayo, con 0,5 CPU, 512 MB y `LIMITE_POR_MINUTO=2400` en ambas corridas. Comparar la caché de 20 s con `CARTA_TTL_MS=0` y revisar el plan SQL de la lectura principal de catálogo con `EXPLAIN (ANALYZE, BUFFERS)`. Registrar en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`:
  - fecha, entorno y commit;
  - p95, errores, memoria e iteraciones descartadas de EQ04, junto con el plan SQL observado;
  - el resultado de EQ01.

  Guardar los reportes completos fuera del repositorio.

## 7. Verificación integral

- [ ] 7.1 Ejecutar `npm run verificar` en `backend/` y en `frontend/`, y `openspec validate --all --strict`; todo en verde.

## Workflow follow-up

- Subir la propuesta en la rama `avance-2/carta-por-negocio`, que nace de `avance-1/guia-visual`.
- Verificar y archivar el cambio después de la revisión.
