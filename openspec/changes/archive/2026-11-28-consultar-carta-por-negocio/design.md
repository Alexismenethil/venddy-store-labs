# Design

## Context

Situación de partida:
- La API usa `pg` con un pool propio, comprueba al arrancar que su rol no sea privilegiado y prueba la integración contra `venddy_pruebas`.
- El esquema no tiene tablas.
- Hay dos roles: `venddy_propietario`, para el esquema, y `venddy_app`, sin BYPASSRLS, para operar.
- La revisión de arquitectura ya trata `@prisma/*` y `src/generated/` como acceso a datos: solo infraestructura y composición pueden importarlos.
- El módulo de catálogo tiene el motor de temas del avance 1.

Ver `proposal.md` para el porqué y las specs para el comportamiento exigido.

## Goals / Non-Goals

**Goals:**

- Un modelo de datos de catálogo que sirva sin cambios a los pedidos del avance 4 y a la administración del avance 8.
- Aislamiento por negocio en la base de datos, comprobable con una consulta al catálogo de PostgreSQL (EQ01).
- Carta pública con p95 ≤ 500 ms a 32 consultas por segundo con 0,5 CPU y 512 MB (EQ04), medida con y sin caché.

**Non-Goals:**

- Resolver el subdominio desde la cabecera `Host`: lo hará la web en el avance 3.
- Escribir en el catálogo desde la API.
- Usar Redis o una caché compartida entre instancias (RC05: una instancia).

## Decisions

### 1. Subdominio en la ruta

`GET /api/v1/negocios/{subdominio}/carta`. Precisa la ruta `GET /api/v1/carta` del Sprint 1 sin cambiar su intención: la web atiende `<subdominio>.venddy.store` y llama a esta ruta con el subdominio.

El contrato valida el formato con el patrón `^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$`. Un negocio suspendido responde igual que uno inexistente para no revelar el registro.

Alternativas descartadas:
- **Resolver por `Host` o `X-Forwarded-Host`:** exige que la API viva bajo el dominio del negocio o confiar en la cabecera de un proxy, y complica CORS y la caché de un CDN.
- **Parámetro de consulta o cabecera propia:** la cabecera obliga a una solicitud previa de CORS, y ninguna de las dos expresa el recurso con claridad.

### 2. Prisma 7.10.1 sobre el pool existente

`prisma`, `@prisma/client` y `@prisma/adapter-pg` se fijan en `7.10.1` exactos para reproducir la instalación, los cambios de esquema y la generación del cliente.

- **Generador:** `prisma-client` con `moduleFormat = "cjs"` y salida en `src/generated/prisma/`, sin versionar. Se genera al instalar y al compilar.
- **Conexión:** `@prisma/adapter-pg` recibe el `Pool` que ya crea la API. Hay un solo pool, un solo rol, la misma comprobación de salud y el mismo cierre ordenado.
- **Esquema:** un archivo por módulo en `prisma/esquema/`: `base.prisma`, `plataforma.prisma` y `catalogo.prisma`.
- **Configuración:** `prisma.config.ts` lee la URL de esquema de `process.env.DATABASE_URL_PROPIETARIO`. Los comandos de migración y semilla exigen esa URL al ejecutarse. Generar el cliente, instalar y compilar funciona sin credenciales ni conexión a la base. La API sigue con `DATABASE_URL` y `venddy_app` (RC10).

Alternativas descartadas:
- **SQL directo con `pg`:** sin historial de cambios de esquema y con el mapeo a mano.
- **Prisma 8:** todavía es candidata.
- **Drizzle o Kysely:** quedan fuera del stack decidido (RC02).

### 3. Modelo de datos

| Tabla | Módulo | Columnas principales |
|---|---|---|
| `negocios` | plataforma | `subdominio` único, `nombre`, `estado` (`activo`, `suspendido`) |
| `temas_de_carta` | catálogo | `negocio_id` como clave; paleta, colores propios opcionales, tipografía, forma de foto, estilo de fondo y foto de fondo |
| `secciones` | catálogo | `nombre`, `orden`, `visible` |
| `productos` | catálogo | `seccion_id`, `nombre`, `descripcion`, `foto`, `orden`, `visible`, `disponible` |
| `tamanos` | catálogo | `producto_id`, `nombre`, `precio_centimos`, `sabores_maximos`, `orden`, `disponible` |
| `sabores`, `toppings` | catálogo | del negocio, compartidos por sus productos, con disponibilidad. `toppings` incluye `precio_centimos`. |
| `productos_sabores`, `productos_toppings` | catálogo | enlaces; `productos_toppings.incluido` |

Reglas del modelo:
- **Claves:** UUID v7 con `uuidv7()` de PostgreSQL 18, ordenados en el tiempo para que los índices crezcan al final.
- **Importes:** enteros en céntimos con `CHECK (precio_centimos >= 0)`.
- **Opciones del tema:** tipos enumerados con los mismos valores del contrato.
- **Datos de negocio:** toda tabla del catálogo lleva `negocio_id`. Sus claves foráneas son compuestas, por ejemplo `(negocio_id, seccion_id)` hacia `secciones (negocio_id, id)`, así una fila no puede apuntar a otro negocio aunque una política falle.
- **Índices:** el que crea la restricción única de `negocios.subdominio`; `(negocio_id, orden)` en secciones; `(negocio_id, seccion_id, orden)` en productos; `(negocio_id, producto_id, orden)` en tamaños. La carta los recorre en orden sin ordenar en memoria.

### 4. RLS y contexto de negocio

Cada tabla con `negocio_id` recibe, en SQL escrito dentro del cambio de esquema (RC11), `ENABLE` y `FORCE ROW LEVEL SECURITY` y una política:

```sql
USING (negocio_id = nullif(current_setting('app.negocio_id', true), '')::uuid)
WITH CHECK (negocio_id = nullif(current_setting('app.negocio_id', true), '')::uuid)
```

Sin contexto, la comparación da nulo y no pasa ninguna fila. `nullif` evita el error que causaría el valor vacío que una conexión del pool conserva tras una transacción con contexto.

`negocios` es el registro de la plataforma y se consulta antes de conocer el negocio. La migración deja a `venddy_app` solo permiso de lectura en esta tabla, incluidos los entornos que conceden escritura por defecto.

`compartido/infraestructura/contexto-de-negocio.ts` expone `enNegocio(prisma, negocioId, trabajo)`. La carta abre una transacción interactiva con `REPEATABLE READ`, la marca como de solo lectura antes de la primera consulta, fija el contexto con `set_config('app.negocio_id', $1, true)` y lee secciones, productos y variantes en esa misma instantánea.

Un superusuario o un rol con BYPASSRLS ignoran RLS. La API ya rechaza esos roles en producción, y las pruebas usan `venddy_app`.

Alternativas descartadas:
- **Extensión de Prisma que envuelve cada consulta:** una transacción por operación, más viajes a la base y sin instantánea común.
- **Un rol por negocio:** no escala y complica las credenciales.
- **Filtrar solo en el código:** un descuido filtra datos, y EQ01 pide RLS forzado.

### 5. Caché como Decorator

`catalogo/infraestructura/carta-en-cache.ts` implementa el mismo contrato `RepositorioDeCarta` y envuelve al repositorio de Prisma, como fija el patrón del Sprint 1 (ADR-003).

- **Entradas:** un `Map` por `negocioId` con la lectura y su vencimiento. `CARTA_TTL_MS` admite de 0 a 20 000 ms, con 20 000 por defecto. El plazo empieza cuando inicia la lectura. Con 0, el repositorio se consulta directamente para medir sin caché.
- **Concurrencia:** una consulta sin caché comparte su promesa con las simultáneas. Si la entrada vence, se reemplaza o se invalida mientras sigue pendiente, esa lectura no puede volver a poblar la caché.
- **Fallos:** una lectura fallida se descarta y no se guarda.
- **Límite:** 1 000 negocios; al superarlo sale la entrada más antigua.
- **Reloj:** se inyecta para probar el vencimiento sin esperar.
- **Invalidación:** `invalidar(negocioId)` queda expuesto por la composición del módulo para la administración del avance 8.

La caché no es autoritativa (RC07): los pedidos releerán precio y disponibilidad en PostgreSQL.

Cada solicitud vuelve a consultar si el negocio está activo antes de reutilizar una carta en caché.

Express ya responde con una ETag débil. Además, se envía `Cache-Control: no-cache`: el navegador revalida y recibe 304 sin alargar los 20 s de RF-02.

Alternativas descartadas:
- **Redis:** otra pieza que operar con una sola instancia (ADR-003).
- **Caché del CDN o del navegador:** suma su tiempo al plazo de RF-02 y no se puede invalidar por negocio.

### 6. Piezas por módulo

```text
backend/src/
├── compartido/infraestructura/   prisma.ts (cliente con el adaptador) y contexto-de-negocio.ts
├── modulos/plataforma/
│   ├── dominio/                  Negocio, Subdominio y el contrato RepositorioDeNegocios
│   ├── aplicacion/               BuscarNegocioPorSubdominioCasoUso (solo negocios activos)
│   ├── infraestructura/          repositorio-de-negocios.prisma.ts
│   ├── plataforma.modulo.ts      composición
│   └── index.ts                  caso de uso y tipo NegocioPublico
└── modulos/catalogo/
    ├── dominio/carta/            DatosDeCarta, armarCarta (orden, «desde», disponibilidad, secciones vacías) y el contrato RepositorioDeCarta
    ├── aplicacion/               ConsultarCartaCasoUso: negocio, datos, tema con resolverTema y 404 negocio-no-encontrado
    ├── infraestructura/          repositorio-de-carta.prisma.ts y carta-en-cache.ts
    └── presentacion/             carta.rutas.ts
```

Reglas de composición:
- Catálogo usa plataforma solo por su `index.ts`, desde la capa de aplicación.
- `app.ts` compone ambos módulos con el cliente Prisma que crea `servidor.ts`.
- El 404 es un `ErrorDeDominio` de tipo `no-encontrado` con el código `negocio-no-encontrado`, que el manejador de errores ya traduce.

### 7. Contrato

La ruta se agrega primero en `openapi.yaml`, con estas respuestas:
- 200 con `CartaPublica` o 304 sin cuerpo cuando coincide `If-None-Match`;
- 400, 404, 429 y 500 como problemas.

`CartaPublica` contiene:
- `negocio`: nombre y subdominio;
- `tema`: `TemaResuelto` del avance 1;
- `fotoDeFondo`;
- `secciones`, con sus productos. Cada producto trae `desdeCentimos` (nulo cuando no quedan tamaños disponibles), `disponible`, `tamanos`, `sabores` y `toppings`.

El validador también comprueba las respuestas durante las pruebas. Los tipos del frontend se regeneran desde el contrato.

### 8. Semilla de demostración

`prisma/semilla.ts`, ejecutada con `npm run semilla`, escribe en una transacción solo en bases locales o destinadas a demostración. Usa identificadores fijos para los negocios de ejemplo, comprueba sus subdominios antes de cambiar datos y aborta si alguno ya pertenece a otro negocio. Las escrituras de catálogo fijan el contexto del negocio para que también funcionen con un propietario sujeto a RLS. Repetir la semilla conserva las identidades.

Crea dos negocios ficticios con temas distintos:

| Subdominio | Negocio | Tema |
|---|---|---|
| `dulce-portal` | Crepería y heladería | Paleta terracota, tipografía editorial, foto en arco y fondo papel |
| `cafe-alameda` | Cafetería | Paleta carbón, tipografía moderna, foto redondeada y fondo liso |

Cada uno tiene secciones, tamaños, sabores y toppings, con un producto agotado y otro sin foto. Las fotos son las casi reales de `frontend/public/demo/productos/`, que la web sirve; se agregan más de la misma fuente si hacen falta. La subida a almacenamiento de objetos llega en el avance 8 (RC08).

### 9. Pruebas y medición

**Unidad:**
- formato del subdominio;
- `armarCarta`;
- el caso de uso con dobles de los contratos;
- la caché con reloj falso y un repositorio espía;
- el guion de carga, leído como texto.

**Integración contra `venddy_pruebas` con el rol `venddy_app`:**
- la ruta completa;
- RLS: consulta al catálogo de PostgreSQL, sin contexto, acceso cruzado y la carta de un solo negocio;
- la semilla repetible.

Un `globalSetup` del proyecto de integración comprueba que `DATABASE_URL_PRUEBAS` y `DATABASE_URL_PRUEBAS_PROPIETARIO` apuntan a la misma base local de pruebas. Ejecuta `prisma migrate deploy` con la URL de propietario de pruebas. Cada suite usa negocios propios y limpia solo los datos que creó para que las suites puedan ejecutarse en paralelo.

**Carga:** `tests/carga/carta.k6.js` usa una tasa constante de 32 consultas por segundo durante 2 minutos, repartidas entre los dos negocios de la semilla. La meta es `p(95)<=500`, menos de 1 % de respuestas distintas de 200 o fallos de red y cero iteraciones descartadas.
- Corre contra `docker compose up --build -d`, con la API a 0,5 CPU y 512 MB.
- Se ejecuta una vez con caché y otra con `CARTA_TTL_MS=0`. La configuración aislada de ensayo fija `LIMITE_POR_MINUTO=2400` en ambas corridas, por encima de las 1920 solicitudes por minuto del generador.
- Fecha, entorno, commit y resultados van a «Mediciones registradas» del Sprint 1, junto con EQ01.

## Risks / Trade-offs

- [Una transacción interactiva ocupa una conexión mientras dura] → La lectura de la carta son pocas consultas cortas, la caché absorbe la mayoría de las solicitudes y k6 mide el pool de 10 conexiones.
- [El propietario local es superusuario e ignora RLS] → La API y las pruebas usan `venddy_app`, y la revisión del catálogo exige `FORCE` en cada tabla.
- [La carta puede estar desactualizada hasta 20 s] → Lo admiten RF-02 y ADR-003. La administración invalidará al cambiar, y los pedidos releen precios.
- [Memoria de la caché] → El límite de 1 000 cartas de unos 50 KB queda muy por debajo de 512 MB, y k6 registra la memoria del contenedor.
- [Cliente generado sin versionar] → Se genera al instalar y al compilar, y el CI y el Dockerfile lo generan antes de revisar tipos y compilar.
- [Las fotos de demostración las sirve la web] → Son rutas relativas solo para la semilla. El contrato acepta una URL absoluta cuando llegue el almacenamiento de objetos.

## Migration Plan

1. El rol de aplicación existe antes del primer cambio de esquema: en local lo crea `docker/postgres`; en producción, el proveedor.
2. Los cambios de esquema se aplican con `prisma migrate deploy` y las credenciales del propietario. En el Sprint 3 corre como paso previo al despliegue de la API.
3. Los datos de demostración se cargan en una base separada. Producción aplica el esquema con sus propias credenciales y datos.
4. Las migraciones son aditivas. Si se revierte el despliegue de la API, se conservan las tablas y los datos.
