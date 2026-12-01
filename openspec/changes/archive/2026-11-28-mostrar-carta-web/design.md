# Design

## Context

- **Frontend:** Next.js 16 con Cache Components, Tailwind CSS 4 con los tokens del tema y Jest con jsdom. La web es la capa de presentación: precios, disponibilidad y tema llegan resueltos por la API y la web no recalcula reglas del negocio.
- **Guía visual de la carta:** ya trae `TemaDeCarta`, `FotoDeProducto`, `TarjetaDeProducto` (precio con línea guía), `RejillaDeSeccion` (primer producto destacado), `PestanaDeSeccion` (botón con `aria-pressed`) y la cabecera de sección de `/guia-visual`. La tarjeta usa un tipo local con un solo `precioCentimos`.
- **API:** `GET /api/v1/negocios/{subdominio}/carta` responde 200, 304, 400, 404, 429 o 500, con una caché de hasta 20 s y `Cache-Control: no-cache`. Limita a `LIMITE_POR_MINUTO` solicitudes por IP.
- **Datos:** la semilla deja `dulce-portal` y `cafe-alameda`. Las fotos son rutas `/demo/productos/*.webp` que sirve la web.
- **Límites de jsdom:** no implementa `HTMLDialogElement.showModal`, ni calcula diseño ni desplazamiento.

Ver `proposal.md` para el porqué y las specs para el comportamiento.

## Goals / Non-Goals

**Goals:**

- HTML generado en el servidor, para que el contenido y la foto principal no esperen JavaScript (LCP).
- JavaScript del navegador solo para la navegación por secciones y la hoja.
- Comprobar en un navegador real, con Playwright y Lighthouse, lo que jsdom no puede medir.

**Non-Goals:**

- Cantidad, nota, total y «Agregar al pedido» en la hoja (avance 4).
- Búsqueda en la carta y modo sin conexión.
- DNS comodín y dominio en Vercel (Sprint 3).

## Decisions

### 1. Subdominio con `proxy.ts` y una ruta interna

`src/lib/subdominio.ts` extrae el subdominio del `Host`:
- quita el puerto y exige una sola etiqueta válida de negocio antes del sufijo exacto `.${DOMINIO_RAIZ}`. El dominio raíz es `localhost` en desarrollo y `venddy.store` en producción;
- descarta los reservados `www`, `api`, `admin` y `app`.

`src/proxy.ts` reescribe `/` de ese host a `/carta/<subdominio>` y conserva la consulta. Los demás hosts y rutas no cambian, y el `matcher` excluye `_next`, `demo` y los archivos estáticos. La ruta directa `/carta/<subdominio>`, para las vistas previas, aplica la misma validación del identificador y excluye los reservados antes de consultar la API.

Alternativas descartadas:
- **`rewrites` con `has: host` en `next.config.ts`:** no deja excluir reservados ni probar la regla.
- **Rutas por negocio (`venddy.store/c/<negocio>`):** RF-01 pide el subdominio.

### 2. Página dinámica, sin caché de datos de Next

`src/app/carta/[subdominio]/page.tsx` envuelve el contenido en `<Suspense>`, con un esqueleto de la composición de la carta.

`leerCarta(subdominio)` llama a `consultarCarta` con `cache: 'no-store'` y devuelve uno de tres estados:
- `lista`: la carta;
- `no-encontrada`: la API respondió 404 o 400;
- `no-disponible`: falla de red, plazo vencido, 429 o 5xx.

Usa `cache` de React para que `generateMetadata` (título con el nombre del negocio) y la página compartan una sola solicitud por visita. El plazo con `AbortSignal` desactiva la memoización automática de `fetch`.

Comportamiento por estado:
- `no-encontrada`: `notFound()` muestra `not-found.tsx` y Next agrega `noindex`. Si el esqueleto ya empezó a enviarse, la respuesta web conserva el estado 200. La API sigue devolviendo 404 para un negocio inexistente o suspendido.
- `no-disponible`: muestra `CartaNoDisponible`, cuyo botón «Reintentar» es un formulario GET a la misma ruta y funciona sin JavaScript.
- Errores inesperados: `error.tsx` muestra el mismo aviso y reintenta con `retry()`, sin detalles técnicos.

Alternativas descartadas:
- **Consultar la API en el proxy para responder 404 antes del esqueleto:** suma una solicitud y su latencia a cada visita. La página igual tendría que manejar el 404, porque el negocio puede suspenderse entre ambas consultas.
- **`'use cache'` con `cacheLife`:** retrasa los cambios más allá de los 20 s de RF-02.

### 3. Tipos del contrato en todos los componentes

Desaparece `componentes/carta/tipos.ts`. `src/lib/api.ts` exporta `CartaPublica`, `SeccionDeCarta` y `ProductoDeCarta` desde `tipos-api.ts`, y la guía visual usa las mismas formas en `ejemplos.ts`. Si el contrato cambia, el frontend deja de compilar.

Alternativa descartada: mantener tipos locales y convertir la respuesta, porque duplica el contrato y puede desincronizarse.

### 4. Composición según la guía visual

La carta aplica los requisitos «Tema aplicado por variables», «Rejilla de la sección», «Tarjeta de producto», «Producto sin foto», «Producto agotado» y «Accesibilidad básica». Su estructura, de arriba abajo:
- el nombre del negocio como `h1`;
- la navegación por secciones;
- cada sección con la cabecera de la guía: número en itálica, etiqueta en mayúsculas, título display y cantidad de productos;
- la rejilla de tarjetas.

Elementos nuevos, tomados de la misma guía:
- **Miniatura en cada pestaña:** la foto del primer producto de la sección.
- **«+» sobre la foto:** es una señal visual (`aria-hidden`). La acción la lleva un único botón «Ver <producto>» que cubre la tarjeta, con `aria-haspopup="dialog"`. La tarjeta solo es interactiva cuando la carta le pasa `alElegir`; en `/guia-visual` no lo es.
- **Precio de la tarjeta:** con varios tamaños disponibles, «Desde» y `desdeCentimos`. Con uno, muestra ese precio. Cuando la API marca el producto como no disponible o no queda ningún tamaño disponible, muestra «Agotado» sin precio.

### 5. Navegación por secciones

`NavegacionDeSecciones` es un componente cliente.
- Es una barra fija con un enlace `#seccion-<id>` por sección.
- Reutiliza `PestanaDeSeccion`, que ahora admite `href` y, en ese modo, `aria-current="true"`. Sin `href` conserva el modo botón de la guía.
- Un `IntersectionObserver` marca la sección visible y desplaza su enlace a la vista en pantallas angostas.
- Las secciones llevan `scroll-margin-top` con la altura de la barra.
- Con movimiento reducido, el desplazamiento es instantáneo.

Alternativa descartada: pestañas (`role="tablist"`) que reemplazan el contenido, porque la carta es un documento largo y los enlaces conservan el recorrido y la búsqueda del navegador.

### 6. Hoja con `<dialog>` y la URL

`HojaDeProducto` es un componente cliente sobre `<dialog>` con `showModal()`. El navegador aporta la capa superior, el fondo inerte, el foco dentro de la hoja y Escape.

**Composición, según la guía:**
- foto arriba con degradado y el nombre en display y la descripción superpuestos. El área bajo el texto conserva su contraste incluso con fotos claras;
- botón circular de cerrar arriba a la izquierda;
- panel del color de superficie del tema, con esquinas redondeadas sobre la foto y con:
  - los tamaños con precio y sabores máximos;
  - los sabores;
  - los toppings con «Incluido» o su precio.

En el teléfono es una hoja inferior a todo el ancho; desde `sm`, un modal centrado con el fondo desenfocado. Todo sale de la carta ya cargada, sin otra solicitud.

**Estado en la URL:**
- Abrir agrega `?producto=<id>` con `window.history.pushState`, que Next integra con `useSearchParams` sin volver al servidor.
- Escape o el botón cierran con `history.back()` si la hoja agregó la entrada, o con `replaceState` si llegó desde un enlace.
- Atrás cierra la hoja al cambiar `useSearchParams`, y el foco vuelve al botón de la tarjeta.
- Una carta abierta con `?producto=` muestra al hidratarse la hoja de un producto presente en la carta. Al cerrar desde un enlace directo, el foco va a la tarjeta correspondiente.

Alternativas descartadas:
- **Rutas interceptadas de Next:** una solicitud al servidor por hoja y más estructura.
- **Una biblioteca de diálogos:** otra dependencia para lo que la plataforma ya ofrece.

### 7. LCP y peso

- Solo la foto del primer producto usa `fetchPriority="high"` y `loading="eager"`, que Next 16 recomienda en lugar de `priority`. Las demás cargan bajo demanda.
- Las miniaturas piden el ancho que muestran (`sizes`).
- Las fuentes del tema llegan por las variables de `next/font`, sin precarga y con respaldo ajustado, sin saltos de diseño.

### 8. Pruebas

**Jest y Testing Library:**
- tarjeta: «Precio en soles», «Forma de foto del tema», «Precio desde varios tamaños», «Tarjeta sin tamaños disponibles» y «Producto agotado con tamaños disponibles»;
- navegación: «Enlace a cada sección»;
- hoja: «Hoja con variantes»;
- regla del proxy: «Subdominio reservado»;
- `leerCarta` con un doble de `consultarCarta`: «API sin respuesta»;
- configuración de Lighthouse: «Umbrales de Lighthouse».

**Playwright en `frontend/e2e/`, con Chromium y perfil de teléfono:**
- «Carta en su subdominio» y «Carta no encontrada»;
- «Sección actual marcada»;
- «Cerrar la hoja con Escape», «Atrás cierra la hoja» y «Hoja desde un enlace».

Corren contra `http://<subdominio>.localhost:3000` con la web compilada, la API y la semilla. Chromium resuelve `*.localhost` a la máquina local.

**Trazabilidad:** la revisión suma `frontend/e2e/**/*.spec.ts`, y la regla de `openspec/config.yaml` pasa a «su prueba Jest o Playwright lleva exactamente el mismo nombre».

Alternativa descartada: Cypress, porque cada subdominio es otro origen y exige `cy.origin`.

### 9. Lighthouse

`@lhci/cli` lee `frontend/lighthouserc.json`:
- **Recolección:** `/` de `dulce-portal.localhost` y `cafe-alameda.localhost`, en móvil, 3 corridas por URL. Lighthouse aplica el perfil de red móvil y la reducción de CPU directamente durante la carga con `throttlingMethod: devtools`.
- **Umbrales:** `largest-contentful-paint` con `maxNumericValue` 2500 y `categories:accessibility` con `minScore` 0,9. Ambos se comprueban como error con `aggregationMethod: 'median'` para cada URL.
- **Resultados:** `upload.target` es `filesystem`, en `.lighthouseci/`, que git ignora. No se usa el almacenamiento público temporal.

Fecha, entorno, commit y resultados de EQ04 (LCP) y EQ13 (accesibilidad) van a «Mediciones registradas».

Alternativa descartada: PageSpeed Insights o métricas de usuarios reales, porque necesitan una URL pública y tráfico (Sprint 3).

### 10. Trabajo `recorridos` en el CI

1. Levanta PostgreSQL con Compose.
2. En el backend: `npm ci`, `esquema:aplicar`, `semilla` y `build`, e inicia la API en segundo plano. Los comandos de esquema y semilla usan `DATABASE_URL_PROPIETARIO` de la base del job. La API usa la conexión de aplicación.
3. En el frontend: `npm ci` y `build`, e inicia `next start` con `API_URL` del job y `DOMINIO_RAIZ=localhost`.
4. Espera `/salud/listo` y la web.
5. Instala Chromium de Playwright y ejecuta los recorridos. Lighthouse usa el ejecutable de Chromium instalado por Playwright, indicado con `CHROME_PATH`.
6. Si fallan, publica el informe de Playwright.

`imagen` pasa a depender de `especificaciones`, `backend`, `frontend` y `recorridos`.

Alternativas descartadas:
- **`next dev`:** no representa el LCP de producción.
- **La API desde su imagen Docker:** repite la construcción del trabajo `imagen`.

## Risks / Trade-offs

- [La API limita por IP, y con la carta renderizada en el servidor todas las visitas llegan desde la IP de la web] → En local y en el CI el volumen queda lejos de 600 por minuto. Antes de publicar (Sprint 3), la web se identificará ante la API con una clave de servicio y reenviará la IP del comensal; la API limitará por esa IP solo con la clave válida.
- [Primera optimización de imagen lenta en una compilación nueva] → Lighthouse corre 3 veces por URL y usa la mediana; los recorridos visitan antes las cartas.
- [Variación del LCP en el CI] → Lighthouse aplica los límites móviles de red y CPU durante la navegación. Si fluctúa, la medición registrada se toma en local con el mismo comando.
- [jsdom sin `<dialog>`] → Jest prueba el contenido; Playwright prueba foco, Escape y atrás en Chromium.
- [Atrás podría mover el desplazamiento] → «Atrás cierra la hoja» compara la posición; si cambia, la hoja guarda y restaura `scrollY`.
- [`*.localhost` fuera de Chromium] → Los recorridos y Lighthouse usan Chromium; en producción el subdominio lo resuelve el DNS comodín del Sprint 3.
