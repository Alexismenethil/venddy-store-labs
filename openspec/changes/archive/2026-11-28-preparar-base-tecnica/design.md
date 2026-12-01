# Design

## Context

El repositorio solo tiene la documentación del Sprint 1 y el demo Angular en memoria (`tecnologia/`). El diseño interno de Pedidos fija las capas `dominio`, `aplicacion`, `infraestructura` y `presentacion`, con `index.ts` como API pública. Se seguirá la estructura del ejemplo de laboratorio con `backend/package-lock.json`, Swagger en `/api-docs`, `backend/Dockerfile`, `compose.yaml` y `.github/workflows/ci.yml`. El entregable del Sprint 2 no fija versiones: se adoptan las más recientes que el resto de la cadena admite (decisión 2).

## Goals / Non-Goals

**Goals:**

- Una estructura que se explique sola: cada carpeta es un módulo o una responsabilidad de Clean Architecture.
- Que las decisiones del Sprint 1 se comprueben con pruebas, no con revisión manual.
- Que el mismo código corra igual en local, en CI y en el contenedor que irá a Render.

**Non-Goals:**

- Modelos, migraciones, RLS y semilla: se diseñan con las primeras tablas (avance 2).
- Autenticación, Socket.IO y frontend.
- Publicar la imagen en un registro o desplegarla.

## Decisions

### 1. Estructura de `backend/`

```text
backend/
├── openapi/openapi.yaml       contrato (fuente de verdad de la API)
├── src/
│   ├── compartido/            piezas comunes, con las cuatro responsabilidades
│   │   ├── dominio/           ErrorDeDominio
│   │   ├── aplicacion/        ConsultarSaludCasoUso y su contrato DependenciaVerificable
│   │   ├── infraestructura/   configuración, bitácora, PostgreSQL, cierre ordenado
│   │   └── presentacion/      HTTP: problemas, seguridad, contrato, salud
│   ├── modulos/               un módulo de negocio por carpeta (desde el avance 2)
│   ├── app.ts                 raíz de composición: arma Express con sus dependencias
│   └── servidor.ts            arranque: configuración, pool, comprobación del rol, señales
└── tests/
    ├── unidad/                sin E/S: dominio, casos de uso con dobles, utilidades
    ├── integracion/           HTTP real contra PostgreSQL `venddy_pruebas`
    └── arquitectura/          dependencias, tamaño, trazabilidad y CI
```

`compartido` usa las mismas cuatro responsabilidades que un módulo: la regla de dependencias es una sola en todo el código. Alternativa descartada: carpetas técnicas planas (`middlewares/`, `utils/`), que mezclan capas y no se pueden verificar.

### 2. Cadena de herramientas

| Pieza | Versión | Motivo |
|---|---|---|
| Node.js | 26.13.1 | LTS activa, con soporte hasta abril de 2029; la misma en desarrollo, CI y Docker. |
| TypeScript | 6.0.3 | Última versión con API de JavaScript. La 7.0 aún no la publica, y sin ella no funcionan typescript-eslint ni el chequeo de tipos de Next.js. |
| Lint y formato | Biome 2.6 | Un solo binario para lint y formato en backend y frontend; no depende de la API de TypeScript. |
| API | Express 5.3 | Decisión documentada en RC02. |
| Contrato | OpenAPI 3.1.1 | Alineado con JSON Schema 2020-12 y admitido por el validador; la 3.2 aún no lo es. |
| Pruebas | Jest 30.5 con `@swc/jest` | Jest es requisito del curso; SWC transforma TypeScript en milisegundos. |
| Base de datos | PostgreSQL 18.7 | Versión estable vigente y disponible en Neon; ofrece `uuidv7()` para claves ordenadas por tiempo desde el avance 2. |
| ORM | Prisma 7.10.1 (avance 2) | Cliente sin motor nativo y adaptador de PostgreSQL; la 8.0 sigue como candidata. |

`tsc` compila `src/` a CommonJS en `dist/` y `tsx watch` ejecuta TypeScript en desarrollo. CommonJS evita el modo ESM experimental de Jest, y Node 26 permite `require()` de paquetes ESM. TypeScript 7 se adoptará en un cambio propio cuando Next.js lo admita; Biome y el revisor de arquitectura ya no dependen de la API de TypeScript.

### 3. Contrato primero con validación en tiempo de ejecución

`openapi.yaml` (OpenAPI 3.1.1) se escribe antes que el código. `express-openapi-validator` aplica el contrato a las solicitudes de la API y comprueba las respuestas de las operaciones en pruebas. Swagger UI, sus recursos y el JSON se sirven desde `/api-docs` antes del validador y se verifican con pruebas propias. La raíz de composición lee el mismo documento y lo entrega a presentación.

### 4. Errores: dominio sin HTTP y Problem Details en presentación

`ErrorDeDominio` lleva un tipo (`no-encontrado`, `conflicto`, `regla-incumplida`, `no-autenticado`, `prohibido`) y un código estable. Solo presentación lo traduce a HTTP (404, 409, 422, 401, 403) con RFC 9457. Los errores de validación del contrato y de lectura de JSON se traducen en el mismo manejador; lo desconocido es `error-interno` sin detalle. Alternativa descartada: lanzar errores HTTP desde casos de uso, que ata el núcleo a Express.

### 5. Bitácora estructurada

`pino` con `pino-http`: JSON en producción, formato legible en desarrollo, silencio en pruebas salvo cuando una prueba captura la salida. El identificador llega en `x-request-id` (letras, dígitos, `.`, `_`, `-`; hasta 128) o se genera con `randomUUID`. La censura usa rutas fijas. Alternativa descartada: `console` o `morgan`, sin estructura ni censura.

### 6. Salud como caso de uso

`ConsultarSaludCasoUso` recibe dependencias que cumplen `DependenciaVerificable`. El adaptador de PostgreSQL usa `select 1` y un plazo de 2 s. La API comprueba el rol de PostgreSQL antes de empezar a escuchar. Una vez en ejecución, `/salud/en-vivo` conserva el 200 si se pierde la conexión y `/salud/listo` informa la falla con 503.

### 7. PostgreSQL con roles separados y un solo pool

`compose.yaml` levanta PostgreSQL 18.7 y crea `venddy_propietario` (dueño del esquema) y, por `docker/postgres/01-roles.sql`, `venddy_app` sin superusuario, sin BYPASSRLS y sin crear bases ni roles, además de la base `venddy_pruebas`. La API usa un único `pg.Pool` con el rol de aplicación; en el avance 2, Prisma 7 lo reutilizará mediante su adaptador para PostgreSQL. Al iniciar, la API consulta `pg_roles` para su usuario: en producción se detiene si es privilegiado; en desarrollo advierte. Alternativa descartada: un solo usuario superusuario, que anula la futura RLS.

### 8. Seguridad HTTP configurable

`helmet` para cabeceras; `cors` con una función que acepta el origen web y sus subdominios con igual protocolo y puerto; `express-rate-limit` por IP con límite configurable, fuera de `/salud`. `trust proxy` se configura por entorno para leer la IP real detrás del proxy de Render.

### 9. Pruebas

Jest 30 usa `@swc/jest` para transformar TypeScript y `tsc --noEmit` para comprobar los tipos por separado. La cobertura V8 exige un mínimo global de 80 % sobre `src/` y excluye el código generado. Los proyectos son `unidad`, `integracion` y `arquitectura`, con `supertest` para HTTP. Las pruebas de integración solo se ejecutan contra una base local cuyo nombre termina en `_pruebas`. Cada escenario de las especificaciones tiene una prueba con el mismo nombre.

### 10. Reglas de arquitectura y trazabilidad como pruebas

Un revisor propio usa el analizador de SWC, el mismo que transforma las pruebas, para leer las importaciones de cada archivo de `src/`, las clasifica por módulo y responsabilidad y aplica la tabla de dependencias; también mide líneas. Otro revisor lee los escenarios de `openspec/` y los compara con los nombres de las pruebas. Ambos se prueban primero con archivos de ejemplo que contienen cada violación. Alternativa descartada: `dependency-cruiser`, una dependencia más y reglas menos legibles en la sustentación.

| Desde | Puede importar |
|---|---|
| `dominio` | dominio |
| `aplicacion` | dominio, aplicación, índice de otro módulo |
| `infraestructura` | dominio, aplicación, infraestructura, paquetes |
| `presentacion` | dominio, aplicación, presentación, paquetes salvo clientes de base |
| `index.ts` de un módulo | dominio y aplicación públicos de su módulo |
| `*.modulo.ts`, `app.ts`, `servidor.ts` | dependencias de su ámbito para componer la aplicación |

### 11. Contenedores

`backend/Dockerfile` multietapa sobre `node:26.13.1-alpine3.24`: dependencias, compilación y una imagen final con dependencias de producción, `dist/` y `openapi/`, usuario `node` y `HEALTHCHECK` a `/salud/en-vivo`. En `compose.yaml`, la base usa `postgres:18.7-alpine3.24` y el servicio `api` usa el rol de aplicación y los límites del entorno objetivo (0,5 CPU y 512 MB, AC04). Puertos locales: API 4000 (Next.js usará 3000) y PostgreSQL 5435, enlazado solo a `127.0.0.1`.

### 12. Integración continua

Tres trabajos con las acciones oficiales v7 y Node tomado de `.nvmrc`: `especificaciones` (`openspec validate --all --strict`), `backend` (PostgreSQL con el mismo `compose.yaml`, `npm ci`, tipos, lint y formato con Biome, y pruebas con cobertura publicada como artefacto) e `imagen` (`docker build`), que depende de los dos anteriores. Sin `continue-on-error`. Una prueba de arquitectura lee el flujo para comprobar disparadores, dependencias y ausencia de tolerancia a fallas.

## Risks / Trade-offs

- TypeScript 7 aún no publica API de JavaScript → se adopta en un cambio propio cuando Next.js lo admita; la suite de Jest y la compilación validan la migración.
- Biome tiene menos reglas que ESLint con sus complementos → se usan sus reglas recomendadas; una regla que falte se evalúa en un cambio propio.
- La validación de respuestas solo corre en pruebas → una respuesta fuera del contrato se detecta en CI, no en producción.
- Un `trust proxy` mal configurado hace que todos los clientes compartan IP y el límite → el valor de producción se fija y se prueba en el Sprint 3.
- La trazabilidad compara nombres exactos → renombrar un escenario obliga a renombrar su prueba; es intencional.
- Los límites de 0,5 CPU hacen más lenta la API en contenedor → para programar se usa `npm run dev`; el contenedor se reserva para ensayos.

## Migration Plan

No hay datos ni despliegue previos. Revertir el commit del avance deshace el cambio.
