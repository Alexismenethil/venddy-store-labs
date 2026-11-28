# Design

## Context

El repositorio solo tiene la documentación del Sprint 1 y el demo Angular en memoria (`tecnologia/`). El diseño interno de Pedidos fija las capas `dominio`, `aplicacion`, `infraestructura` y `presentacion`, con `index.ts` como API pública. Se seguirá la estructura del ejemplo de laboratorio con `backend/package-lock.json`, Swagger en `/api-docs`, `backend/Dockerfile`, `compose.yaml` y `.github/workflows/ci.yml`. El proyecto adopta Node 24 LTS, la versión del ejemplo. El entregable del Sprint 2 deja abierta la elección de versión.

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

### 2. TypeScript 6.0 compilado a CommonJS para Node 24

`tsc` compila `src/` a `dist/` y `tsx watch` ejecuta TypeScript en desarrollo. CommonJS permite usar la configuración habitual de Jest con SWC. TypeScript 6.0 está dentro del rango soportado por typescript-eslint y proporciona la API del compilador que usa el revisor de importaciones. Node 24 será la versión común en desarrollo, CI y Docker.

### 3. Contrato primero con validación en tiempo de ejecución

`openapi.yaml` se escribe antes que el código. `express-openapi-validator` aplica el contrato a las solicitudes de la API y comprueba las respuestas de las operaciones en pruebas. Swagger UI, sus recursos y el JSON se sirven desde `/api-docs` antes del validador y se verifican con pruebas propias. La raíz de composición lee el mismo documento y lo entrega a presentación.

### 4. Errores: dominio sin HTTP y Problem Details en presentación

`ErrorDeDominio` lleva un tipo (`no-encontrado`, `conflicto`, `regla-incumplida`, `no-autenticado`, `prohibido`) y un código estable. Solo presentación lo traduce a HTTP (404, 409, 422, 401, 403) con RFC 9457. Los errores de validación del contrato y de lectura de JSON se traducen en el mismo manejador; lo desconocido es `error-interno` sin detalle. Alternativa descartada: lanzar errores HTTP desde casos de uso, que ata el núcleo a Express.

### 5. Bitácora estructurada

`pino` con `pino-http`: JSON en producción, formato legible en desarrollo, silencio en pruebas salvo cuando una prueba captura la salida. El identificador llega en `x-request-id` (letras, dígitos, `.`, `_`, `-`; hasta 128) o se genera con `randomUUID`. La censura usa rutas fijas. Alternativa descartada: `console` o `morgan`, sin estructura ni censura.

### 6. Salud como caso de uso

`ConsultarSaludCasoUso` recibe dependencias que cumplen `DependenciaVerificable`. El adaptador de PostgreSQL usa `select 1` y un plazo de 2 s. La API comprueba el rol de PostgreSQL antes de empezar a escuchar. Una vez en ejecución, `/salud/en-vivo` conserva el 200 si se pierde la conexión y `/salud/listo` informa la falla con 503.

### 7. PostgreSQL con roles separados y un solo pool

`compose.yaml` crea `venddy_propietario` (dueño del esquema) y, por `docker/postgres/01-roles.sql`, `venddy_app` sin superusuario, sin BYPASSRLS y sin crear bases ni roles, además de la base `venddy_pruebas`. La API usa un único `pg.Pool` con el rol de aplicación; en el avance 2, Prisma 7 lo reutilizará mediante su adaptador para PostgreSQL. Al iniciar, la API consulta `pg_roles` para su usuario: en producción se detiene si es privilegiado; en desarrollo advierte. Alternativa descartada: un solo usuario superusuario, que anula la futura RLS.

### 8. Seguridad HTTP configurable

`helmet` para cabeceras; `cors` con una función que acepta el origen web y sus subdominios con igual protocolo y puerto; `express-rate-limit` por IP con límite configurable, fuera de `/salud`. `trust proxy` se configura por entorno para leer la IP real detrás del proxy de Render.

### 9. Pruebas

Jest 30 usa `@swc/jest` para transformar TypeScript y `tsc --noEmit` para comprobar los tipos por separado. La cobertura V8 exige un mínimo global de 80 % sobre `src/` y excluye el código generado. Los proyectos son `unidad`, `integracion` y `arquitectura`, con `supertest` para HTTP. Las pruebas de integración solo se ejecutan contra una base local cuyo nombre termina en `_pruebas`. Cada escenario de las especificaciones tiene una prueba con el mismo nombre.

### 10. Reglas de arquitectura y trazabilidad como pruebas

Un revisor propio usa `ts.preProcessFile` de TypeScript para leer las importaciones de cada archivo de `src/`, las clasifica por módulo y responsabilidad y aplica la tabla de dependencias; también mide líneas. Otro revisor lee los escenarios de `openspec/` y los compara con los nombres de las pruebas. Ambos se prueban primero con archivos de ejemplo que contienen cada violación. Alternativa descartada: `dependency-cruiser`, una dependencia más y reglas menos legibles en la sustentación.

| Desde | Puede importar |
|---|---|
| `dominio` | dominio |
| `aplicacion` | dominio, aplicación, índice de otro módulo |
| `infraestructura` | dominio, aplicación, infraestructura, paquetes |
| `presentacion` | dominio, aplicación, presentación, paquetes salvo clientes de base |
| `index.ts` de un módulo | dominio y aplicación públicos de su módulo |
| `*.modulo.ts`, `app.ts`, `servidor.ts` | dependencias de su ámbito para componer la aplicación |

### 11. Contenedores

`backend/Dockerfile` multietapa sobre `node:24-alpine`: dependencias, compilación y una imagen final con dependencias de producción, `dist/` y `openapi/`, usuario `node` y `HEALTHCHECK` a `/salud/en-vivo`. En `compose.yaml`, el servicio `api` usa el rol de aplicación y los límites del entorno objetivo (0,5 CPU y 512 MB, AC04). Puertos locales: API 4000 (Next.js usará 3000) y PostgreSQL 5433.

### 12. Integración continua

Tres trabajos: `especificaciones` (`openspec validate --all --strict`), `backend` (PostgreSQL con el mismo `compose.yaml`, `npm ci`, tipos, lint y pruebas con cobertura publicada como artefacto) e `imagen` (`docker build`), que depende de los dos anteriores. Sin `continue-on-error`. Una prueba de arquitectura lee el flujo para comprobar disparadores, dependencias y ausencia de tolerancia a fallas.

## Risks / Trade-offs

- Una futura actualización de TypeScript se verificará con la API del compilador, el lint y la suite de Jest.
- La validación de respuestas solo corre en pruebas → una respuesta fuera del contrato se detecta en CI, no en producción.
- Un `trust proxy` mal configurado hace que todos los clientes compartan IP y el límite → el valor de producción se fija y se prueba en el Sprint 3.
- La trazabilidad compara nombres exactos → renombrar un escenario obliga a renombrar su prueba; es intencional.
- Los límites de 0,5 CPU hacen más lenta la API en contenedor → para programar se usa `npm run dev`; el contenedor se reserva para ensayos.

## Migration Plan

No hay datos ni despliegue previos. Revertir el commit del avance deshace el cambio.
