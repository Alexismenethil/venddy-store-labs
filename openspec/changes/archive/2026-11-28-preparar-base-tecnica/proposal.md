# Proposal

## Why

El Sprint 1 decidió un monolito modular con Clean Architecture (ADR-001, ADR-002) y fijó metas de mantenibilidad, diagnóstico y entrega verificable (AC05, AC09, AC10). Antes del primer módulo de negocio hace falta una base ejecutable que haga cumplir esas decisiones desde el primer commit, para que cada avance se construya sobre reglas comprobadas y no sobre convenciones.

## What Changes

- Nueva API en `backend/` (Node.js 26 LTS, TypeScript 6, Express 5) con raíz de composición y arranque con cierre ordenado.
- Configuración validada al iniciar, sin exponer secretos.
- Salud del servicio: en vivo (proceso) y listo (PostgreSQL).
- Errores en formato Problem Details (RFC 9457) con identificador de solicitud y bitácora estructurada sin secretos.
- Contrato primero con `backend/openapi/openapi.yaml` (OpenAPI 3.1.1) publicado en `/api-docs`. Se validan las solicitudes a las operaciones de la API y sus respuestas se comprueban en las pruebas.
- Seguridad base: cabeceras, orígenes del dominio y sus subdominios, límite de solicitudes y una credencial de PostgreSQL sin privilegios de propietario.
- PostgreSQL 18 en Docker Compose con rol propietario y rol de aplicación separados (RC10, RC11).
- Reglas de arquitectura y trazabilidad como pruebas automáticas: dependencias entre capas y módulos, archivos de 300 líneas o menos y un escenario por prueba.
- Imagen Docker de la API y flujo de GitHub Actions: OpenSpec estricto, tipos, lint, pruebas con cobertura y construcción de la imagen.

## Capabilities

### New Capabilities

- `operacion-del-servicio`: configuración, salud, errores uniformes, identificador de solicitud, bitácora y cierre ordenado.
- `contrato-api`: publicación del contrato OpenAPI y su aplicación a solicitudes y respuestas.
- `seguridad-base`: cabeceras, orígenes permitidos, límite de solicitudes y credenciales de base de datos separadas.
- `reglas-de-arquitectura`: dependencias permitidas entre capas y módulos, y tamaño máximo de archivos.
- `integracion-continua`: comprobaciones que bloquean un cambio fallido, cobertura mínima y escenarios con prueba.

### Modified Capabilities

Ninguna: es el primer cambio del proyecto.

## Impact

- Código nuevo: `backend/`, `docker/postgres/`, `compose.yaml`, `.github/workflows/ci.yml` y `.nvmrc`.
- Sin cambios en `docs/` ni en el demo de `tecnologia/`; el README suma la estructura y la ejecución local.
- Dependencias nuevas: Express 5, cliente de PostgreSQL, validador OpenAPI, Swagger UI, bitácora estructurada, Jest y Biome (lint y formato).
- Trazabilidad: ADR-001, ADR-002, ADR-005 (base), RC02, RC10, RC11, RC14, AC05, AC09, AC10, EQ05, EQ09 y EQ10.
- Fuera de alcance: Prisma, migraciones, RLS y datos sembrados (avance 2, con las primeras tablas); frontend (avances 1 y 3); acceso del personal (avance 5); despliegue (Sprint 3).
