# Venddy Store

## Nombre
Alexis Huamani Rivera · 27220106

## Descripción
Plataforma multiempresa para negocios de comida: carta QR, pedidos, cocina, caja, inventario y reportes de ventas. Monolito modular con Clean Architecture.

## Caso de estudio
Venddy Store · `venddy.store`.

## Curso
IS-488 Arquitectura de Software · UNSCH · 2026-II.

Docente de laboratorio: Ing. Lizbeth Jaico Quispe.

## Estructura

| Carpeta | Contenido |
|---|---|
| `docs/`, `img/` | Análisis, arquitectura, diseño y C4 (Sprint 1). |
| `openspec/` | Especificaciones SDD: `specs/` describe lo que hace el sistema; `changes/` registra cada avance. |
| `backend/` | API Express 5. `src/compartido/` y `src/modulos/<modulo>/` se dividen en `dominio`, `aplicacion`, `infraestructura` y `presentacion`. |
| `backend/openapi/` | Contrato OpenAPI 3.1.1, publicado en `/api-docs`. |
| `backend/prisma/` | Esquema de Prisma por módulo, cambios de esquema con el SQL de RLS y semilla de demostración. |
| `frontend/` | Web Next.js 16 con React 19 y Tailwind CSS 4. `src/componentes/` tiene la carta y el tema; `src/app/guia-visual/` muestra la guía visual. Los tipos de la API se generan del contrato. |
| `docker/`, `compose.yaml` | PostgreSQL 18 local con rol propietario y rol de aplicación; API con 0,5 CPU y 512 MB. |
| `.github/workflows/` | CI: OpenSpec estricto; en backend y frontend, tipos, Biome y Jest con cobertura, y compilación de la web; recorridos con Newman, Playwright y Lighthouse; después, imagen Docker. |
| `tecnologia/` | Demo Angular del Sprint 1. |

## Ejecución local

Requisitos: Node.js 26.13.1 (`.nvmrc`) y Docker.

```bash
docker compose up -d --wait db
cd backend
npm ci
test -f .env || cp .env.example .env
npm run esquema:aplicar
npm run semilla
npm run dev
```

API en `http://localhost:4000`; contrato interactivo en `http://localhost:4000/api-docs`.

`esquema:aplicar` aplica los cambios de esquema con el rol propietario (`DATABASE_URL_PROPIETARIO`). La API opera con el rol de aplicación (`DATABASE_URL`). Si ya tenías un `backend/.env`, copia la variable del propietario desde `backend/.env.example` y ajústala a tu base local. La semilla crea dos negocios ficticios y se puede repetir. La primera vez también agrega 35 días de ventas ficticias, con clientes de prueba `.test`, para que Inicio y Reportes muestren tendencias. Sus cartas están en `http://localhost:4000/api/v1/negocios/dulce-portal/carta` y `http://localhost:4000/api/v1/negocios/cafe-alameda/carta`.

En otra terminal, la web:

```bash
cd frontend
npm ci
npm run dev
```

Web en `http://localhost:3000` y guía visual en `http://localhost:3000/guia-visual`. La web consulta la API en `API_URL`, `http://localhost:4000` por defecto (`frontend/.env.example`).

Cada negocio tiene dos estaciones de ejemplo: la Cocina prepara la comida y la Barra solo las bebidas. Los comensales pueden entrar con su cuenta desde «Tu cuenta», en la carta. Sin `GOOGLE_CLIENT_ID` en `backend/.env`, la carta ofrece cuentas de prueba ficticias. Con el ID de un cliente OAuth de Google, muestra el botón oficial; cada subdominio debe estar registrado como origen autorizado en Google.

Para ejecutar la API en Docker, primero levanta PostgreSQL y prepara el esquema y la semilla como se indica arriba. Desde la raíz, ejecuta `docker compose up --build -d`. La web se ejecuta desde `frontend/`.

El panel del operador está en `/plataforma` del dominio raíz. Define `OPERADORES_DE_PLATAFORMA` con los correos autorizados separados por comas. Para revocar el acceso de un operador, retira su correo y reinicia la API. Activa la verificación en dos pasos en las cuentas de los operadores. En local, la configuración de ejemplo permite entrar como Lucía Paredes.

## Verificación

Antes de sustentar, deja Docker, la API local en el puerto 4000 y la web compilada en el puerto 3000 encendidos. Instala OpenSpec, k6 y el Chromium de Playwright según el entorno. Ejecuta desde la raíz:

```bash
bash scripts/verificar-sprint-2.sh
```

El comando ejecuta OpenSpec, Jest con cobertura, Newman, Playwright, Lighthouse, la carga de hasta 2 000 usuarios con comprobación de integridad y la prueba de reportes. Conserva el resumen, con la duración de cada etapa, y el log de cada etapa en `.local/verificaciones-sprint-2/`. Reserva unos 25 minutos para una corrida completa. El estado final es distinto de cero cuando falla una etapa o queda pendiente. La API de carga usa el puerto 4400 y la base ficticia `venddy_ensayo`.

Con `--sin-carga` omite k6 y la corrida baja a unos 5 minutos. Con `--produccion` también comprueba, solo con GET, la salud y el contrato de la API publicada, la portada y una carta. Las direcciones se cambian con `API_PUBLICA`, `URL_PUBLICA` y `CARTA_PUBLICA`.

| Carpeta | Comando | Comprueba |
|---|---|---|
| `backend/` | `npm test` | Pruebas de unidad, integración con PostgreSQL y arquitectura. |
| `backend/` | `npm run test:cobertura` | Lo anterior con cobertura mínima de 80 %. |
| `backend/` | `npm run verificar` | Tipos, Biome, pruebas con cobertura y compilación. |
| `backend/` | `npm run recorridos:api` | Recorridos de la API con Newman contra la API en marcha (`API_URL`, `http://localhost:4000` por defecto). |
| `frontend/` | `npm run verificar` | Tipos, Biome, pruebas y compilación de la web. |
| `frontend/` | `npm run test:cobertura` | Pruebas de la web con cobertura mínima de 80 % en líneas, sentencias y ramas. |
| `frontend/` | `npm run e2e` | Recorridos en Chromium con Playwright, con la API y la web en marcha. |
| `frontend/` | `npm run lighthouse` | LCP y accesibilidad de las dos cartas en la compilación de producción. |
| `frontend/` | `npm run tipos:api` | Regenera los tipos de la web desde el contrato OpenAPI. |
| raíz | `openspec validate --all --strict` | Especificaciones. |

Cada escenario de `openspec/` tiene una prueba con el mismo nombre en `backend/tests/`, `frontend/tests/` o `frontend/e2e/`, o una carpeta de la colección de Newman en `backend/tests/api/`. Una prueba de arquitectura falla si falta alguna.

## Ensayo de carga

El ensayo sube por escalones hasta 2 000 usuarios virtuales con el perfil de carga del Sprint 1. Usa la API en Docker con 0,5 CPU y 512 MB y una base `venddy_ensayo` con 20 negocios y 30 días de historial. Requiere [k6](https://grafana.com/docs/k6/latest/) y PostgreSQL levantado con `docker compose up -d --wait db`.

```bash
cd backend
npm run ensayo:preparar
npm run ensayo -- base
```

Cada corrida dura unos 17 minutos y deja en `backend/tests/carga/.ensayo/<corrida>/` el resumen por escalón, las muestras de CPU y memoria, las llegadas a cocina y la comprobación de integridad. Para comparar con las mismas condiciones, prepara la base antes de cada corrida:

```bash
CARTA_TTL_MS=0 npm run ensayo -- sin-cache
CPUS_DEL_ENSAYO=1 MEMORIA_DEL_ENSAYO=1G npm run ensayo -- un-cpu
npm run ensayo:comparar -- tests/carga/.ensayo/base tests/carga/.ensayo/un-cpu
```

Cada corrida guarda sus resultados antes de devolver el código de k6. El código 99 indica que algún umbral falló y los reportes permiten identificarlo.

El reporte de ventas se mide aparte: una consulta por segundo durante 2 minutos del reporte de los últimos 30 días, con la misma API y la misma base. El resumen queda en `backend/tests/carga/.ensayo/reportes/`.

```bash
npm run ensayo:reportes
```

## Despliegue previsto

Vercel aloja la web, Render la API Express con Socket.IO, Supabase la base PostgreSQL y Cloudflare R2 las fotos. Hobby se reserva para la demostración académica. Antes de publicar `venddy.store` hay que validar los subdominios y la compatibilidad de las migraciones de PostgreSQL 18, incluida `uuidv7()`, con el proyecto Supabase elegido. [Restricciones de despliegue](docs/01-analisis-de-sistema/05-restricciones.md).
