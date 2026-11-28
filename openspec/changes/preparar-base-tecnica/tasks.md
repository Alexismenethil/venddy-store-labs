# Tasks

## 1. Base del proyecto

- [x] 1.1 Crear `backend/` con TypeScript 6.0.3, Express 5, Jest 30 y Biome 2.6 (lint y formato), y fijar Node 26.13.1 en `.nvmrc` y `engines`; verificar con `npm ci`, `npm run typecheck` y `npm run lint`
- [x] 1.2 Configurar Jest con los proyectos `unidad`, `integracion` y `arquitectura`, cobertura V8 y umbral de 80 %; verificar con `npm test -- --listTests`
- [x] 1.3 Agregar PostgreSQL 18.7 a `compose.yaml` con volumen, healthcheck y `docker/postgres/01-roles.sql` (rol propietario, rol de aplicación y base `venddy_pruebas`); verificar con `docker compose up -d --wait db`

## 2. Operación del servicio

- [x] 2.1 Leer y validar la configuración del entorno; pruebas "Variable obligatoria ausente", "Valor inválido sin exponer secretos" y "Valores por defecto en desarrollo" en verde
- [x] 2.2 Definir `ErrorDeDominio`, su traducción a Problem Details y el manejador de errores; pruebas de "Errores uniformes" en verde
- [x] 2.3 Crear la bitácora estructurada con identificador de solicitud y censura; pruebas de "Identificador de solicitud" y "Bitácora sin secretos" en verde
- [x] 2.4 Implementar el caso de uso de salud, el adaptador de PostgreSQL y las rutas `/salud/en-vivo` y `/salud/listo`; pruebas de "Servicio en vivo" y "Servicio listo" en verde
- [x] 2.5 Implementar el arranque y el cierre ordenado; pruebas "Señal de terminación" y "Plazo de cierre vencido" en verde

## 3. Contrato de la API

- [x] 3.1 Escribir `backend/openapi/openapi.yaml` (3.1.1) con salud, problemas y cabeceras; prueba "Contrato legible por máquinas" en verde
- [x] 3.2 Publicar Swagger UI en `/api-docs` y validar solicitudes y respuestas contra el contrato; pruebas de "Contrato publicado", "Solicitudes validadas contra el contrato" y "Respuestas fieles al contrato" en verde

## 4. Seguridad base

- [x] 4.1 Agregar cabeceras de seguridad, orígenes permitidos y límite de solicitudes configurables; pruebas de "Cabeceras de seguridad", "Orígenes permitidos" y "Límite de solicitudes por cliente" en verde
- [x] 4.2 Comprobar el rol de PostgreSQL al iniciar; pruebas de "Credencial de operación restringida" y "Roles separados en el entorno local" en verde

## 5. Reglas de arquitectura y trazabilidad

- [x] 5.1 Implementar la revisión de dependencias y tamaño con archivos de ejemplo para cada violación; pruebas de `reglas-de-arquitectura` en verde
- [x] 5.2 Implementar la revisión de trazabilidad entre escenarios y pruebas; pruebas "Escenario sin prueba" y "Escenarios del repositorio cubiertos" en verde

## 6. Contenedores e integración continua

- [x] 6.1 Crear `backend/Dockerfile` multietapa sobre `node:26.13.1-alpine3.24`, `.dockerignore` y el servicio `api` en `compose.yaml` con límites de 0,5 CPU y 512 MB; verificar `/salud/listo` y `/api-docs` con `docker compose up --build -d`
- [x] 6.2 Crear `.github/workflows/ci.yml` con las acciones oficiales v7 y los trabajos `especificaciones`, `backend` e `imagen`; pruebas "Disparadores del flujo", "Fallas visibles", "Imagen condicionada" y "Umbral de cobertura" en verde
- [x] 6.3 Documentar en el README la estructura y la ejecución local; verificar que cada comando documentado funciona

## 7. Verificación integral

- [x] 7.1 Ejecutar `npm run verificar` (tipos, lint, pruebas con cobertura de al menos 80 % y compilación) y `openspec validate --all --strict`; ambos en verde

## Workflow follow-up

- Subir la rama del avance, abrir el pull request y confirmar que GitHub Actions aprueba.
- Archivar el cambio con `/opsx:archive` después de la revisión.
