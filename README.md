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
| `docker/`, `compose.yaml` | PostgreSQL 18 local con rol propietario y rol de aplicación; API con 0,5 CPU y 512 MB. |
| `.github/workflows/` | CI: OpenSpec estricto, tipos, Biome, Jest con cobertura e imagen Docker. |
| `tecnologia/` | Demo Angular del Sprint 1. |

## Ejecución local

Requisitos: Node.js 26.13.1 (`.nvmrc`) y Docker.

```bash
docker compose up -d --wait db
cd backend
npm ci
test -f .env || cp .env.example .env
npm run dev
```

API en `http://localhost:4000`; contrato interactivo en `http://localhost:4000/api-docs`.

Con contenedores, como en el entorno objetivo: `docker compose up --build -d`.

## Verificación

| Comando | Comprueba |
|---|---|
| `npm test` | Pruebas de unidad, integración con PostgreSQL y arquitectura. |
| `npm run test:cobertura` | Lo anterior con cobertura mínima de 80 %. |
| `npm run verificar` | Tipos, Biome, pruebas con cobertura y compilación. |
| `openspec validate --all --strict` | Especificaciones, desde la raíz del repositorio. |

Los comandos `npm` se ejecutan en `backend/`. Cada escenario de `openspec/` tiene una prueba con el mismo nombre, y una prueba de arquitectura falla si falta alguna.
