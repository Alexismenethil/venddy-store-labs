# Venddy Store

## Nombre
Alexis Huamani Rivera · 27220106

## Descripción
Plataforma multiempresa para negocios de comida: carta QR, pedidos, cocina, caja e inventario. Monolito modular con Clean Architecture.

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
| `.github/workflows/` | CI: OpenSpec estricto; en backend y frontend, tipos, Biome y Jest (cobertura en el backend, compilación en el frontend); después, imagen Docker. |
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

`esquema:aplicar` aplica los cambios de esquema con el rol propietario (`DATABASE_URL_PROPIETARIO`). La API opera con el rol de aplicación (`DATABASE_URL`). Si ya tenías un `backend/.env`, copia la variable del propietario desde `backend/.env.example` y ajústala a tu base local. La semilla crea dos negocios ficticios y se puede repetir. Sus cartas están en `http://localhost:4000/api/v1/negocios/dulce-portal/carta` y `http://localhost:4000/api/v1/negocios/cafe-alameda/carta`.

En otra terminal, la web:

```bash
cd frontend
npm ci
npm run dev
```

Web en `http://localhost:3000` y guía visual en `http://localhost:3000/guia-visual`. La web consulta la API en `API_URL`, `http://localhost:4000` por defecto (`frontend/.env.example`).

Para ejecutar la API en Docker, primero levanta PostgreSQL y prepara el esquema y la semilla como se indica arriba. Desde la raíz, ejecuta `docker compose up --build -d`. La web se ejecuta desde `frontend/`.

## Verificación

| Carpeta | Comando | Comprueba |
|---|---|---|
| `backend/` | `npm test` | Pruebas de unidad, integración con PostgreSQL y arquitectura. |
| `backend/` | `npm run test:cobertura` | Lo anterior con cobertura mínima de 80 %. |
| `backend/` | `npm run verificar` | Tipos, Biome, pruebas con cobertura y compilación. |
| `frontend/` | `npm run verificar` | Tipos, Biome, pruebas y compilación de la web. |
| `frontend/` | `npm run tipos:api` | Regenera los tipos de la web desde el contrato OpenAPI. |
| raíz | `openspec validate --all --strict` | Especificaciones. |

Cada escenario de `openspec/` tiene una prueba con el mismo nombre en `backend/tests/` o `frontend/tests/`, y una prueba de arquitectura falla si falta alguna.
