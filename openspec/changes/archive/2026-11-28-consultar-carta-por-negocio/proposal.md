# Proposal

## Why

El comensal debe abrir la carta del negocio correcto (HU01, RF-01) y ver su oferta real con precios, variantes y disponibilidad (HU02, HU03, RF-02, RF-03). Hoy la API solo resuelve temas: no hay negocios, catálogo ni base de datos de negocio. Este avance crea esa base con aislamiento por empresa desde el primer dato (ADR-005, RC04, EQ01) y con la caché de carta que exige el rendimiento (ADR-003, EQ04), porque los pedidos (avance 4) y la carta web (avance 3) dependen de ella.

## What Changes

- Persistencia con Prisma 7 sobre PostgreSQL 18. Los cambios de esquema corren con el rol propietario, separado del rol de operación (RC10). Las políticas RLS se escriben en SQL dentro de los cambios de esquema (RC11).
- Módulo de plataforma con el registro de negocios y la búsqueda por subdominio. El subdominio inexistente o suspendido se rechaza.
- Catálogo persistido por negocio:
  - secciones y productos con foto, descripción y disponibilidad;
  - tamaños con precio en céntimos, sabores y toppings;
  - tema guardado con el motor del avance 1.
- `GET /api/v1/negocios/{subdominio}/carta`: carta pública con el tema resuelto, primero en el contrato OpenAPI.
- Caché de carta en RAM por negocio, de 20 s, como Decorator del repositorio:
  - con invalidación por negocio;
  - con una sola lectura ante consultas simultáneas.
- RLS forzado en todas las tablas con `negocio_id` y contexto de negocio por transacción. Sin contexto no se ve ningún dato, y el acceso cruzado se rechaza.
- Semilla repetible de datos ficticios: dos negocios con temas distintos y fotos casi reales de demostración.
- Guion k6 para medir EQ04 con y sin caché, y pruebas en PostgreSQL para EQ01. La meta de la carta es un p95 ≤ 500 ms con 0,5 CPU y 512 MB.
- Tipos del frontend regenerados desde el contrato.

## Capabilities

### New Capabilities

- `negocio-por-subdominio`: identificación pública del negocio por su subdominio, formato válido y rechazo de subdominios inexistentes o suspendidos.
- `carta-publica`: consulta de la carta de un negocio: secciones, productos, variantes y disponibilidad, caché y rendimiento bajo carga.
- `aislamiento-por-negocio`: RLS forzado en los datos de cada negocio y contexto de negocio por solicitud.

### Modified Capabilities

- `tema-de-la-carta`: el tema de la carta se resuelve desde las preferencias guardadas del negocio, con Venddy por defecto.

## Impact

- Backend:
  - módulo nuevo `backend/src/modulos/plataforma/`;
  - repositorio, caso de uso, caché y rutas de carta en `backend/src/modulos/catalogo/`;
  - cliente Prisma y unidad de trabajo con contexto de negocio en `backend/src/compartido/infraestructura/`;
  - esquema y cambios de esquema en `backend/prisma/`, y semilla.
- Dependencias: `prisma`, `@prisma/client` y `@prisma/adapter-pg` fijadas en 7.10.1 para reproducir la instalación y la generación del cliente.
- Contrato: ruta y esquemas nuevos en `openapi.yaml`, con `frontend/src/lib/tipos-api.ts` regenerado.
- Pruebas:
  - integración con PostgreSQL, que prepara su esquema antes de correr;
  - revisión de RLS en el catálogo de PostgreSQL;
  - guion k6 en el repositorio;
  - mediciones de EQ01 y EQ04 en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- Trazabilidad: HU01, HU02, HU03, RF-01, RF-02, RF-03, AC01, AC04, EQ01, EQ04, RC04, RC07, RC10, RC11, ADR-003, ADR-005 y ADR-007.
- Fuera de alcance:
  - la carta web por subdominio (avance 3);
  - mesas, tokens QR y pedidos (avance 4);
  - administración del catálogo, subida de fotos y control de stock (avance 8);
  - alta y suspensión de negocios por la plataforma (RF-11, iteración 2).
