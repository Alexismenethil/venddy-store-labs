# Proposal

## Why

El comensal escanea el código QR y necesita ver en su teléfono la carta de ese negocio, con su identidad y sus precios reales (HU01, HU03, RF-01, RF-03). El avance 2 dejó la carta en la API, pero ninguna pantalla la muestra.

Falta la carta web en el subdominio del negocio, con dos condiciones:
- rápida con datos móviles (EQ04: LCP ≤ 2,5 s);
- usable con teclado o lector de pantalla (EQ13: accesibilidad ≥ 90 en Lighthouse).

Es la pantalla sobre la que el avance 4 agregará el pedido.

## What Changes

- **Subdominio:** un proxy de Next.js 16 atiende `<subdominio>.venddy.store`, y `<subdominio>.localhost` en desarrollo, y muestra la carta de ese negocio.
  - Un subdominio sin negocio activo muestra «Carta no encontrada» y pide a los buscadores no indexarla.
  - Los subdominios reservados de la plataforma no se tratan como negocios.
- **Página de la carta:** se renderiza en el servidor con `GET /api/v1/negocios/{subdominio}/carta` y muestra:
  - el tema del negocio y su nombre como título;
  - una navegación fija por secciones que marca la sección visible;
  - las secciones con la rejilla y las tarjetas de la guía visual.
- **Tarjeta conectada al contrato:**
  - precio «desde» cuando hay varios tamaños disponibles;
  - precio único cuando hay uno;
  - «Agotado» sin precio cuando la API informa que el producto no está disponible o no queda ningún tamaño disponible.
- **Hoja de producto de solo lectura:**
  - muestra foto, descripción, tamaños, sabores con la cantidad máxima por tamaño y toppings con «Incluido» o su precio;
  - se abre desde la tarjeta y se refleja en la URL;
  - se cierra con Escape o con atrás y devuelve el foco a la tarjeta.
- **Estados:** de carga, y de API sin respuesta con opción de reintentar.
- **Tipos:** los componentes de la carta y la guía visual usan los tipos del contrato OpenAPI, sin tipos locales duplicados.
- **Medición:** recorridos de extremo a extremo con Playwright y Lighthouse móvil para el LCP (EQ04) y la accesibilidad (EQ13), registrados en las mediciones del Sprint 1.
- **CI:** un trabajo nuevo levanta PostgreSQL, la API con la semilla y la web compilada, y ejecuta los recorridos y Lighthouse.

## Capabilities

### New Capabilities

- `carta-web`: la carta del comensal en el navegador. Abarca:
  - resolución por subdominio;
  - página con navegación por secciones;
  - hoja de producto;
  - estados de carga y de error;
  - rendimiento y accesibilidad medidos.

### Modified Capabilities

- `guia-visual-de-la-carta`: la tarjeta muestra el precio «desde» del contrato y no muestra precio cuando no quedan tamaños disponibles.
- `integracion-continua`: cada cambio también ejecuta los recorridos de la carta en un navegador.

## Impact

- **Frontend:**
  - `src/proxy.ts`;
  - la ruta `src/app/carta/[subdominio]/`, con su página, su estado de carga, su página de no encontrada y su aviso de error;
  - componentes de navegación y hoja en `src/componentes/carta/`;
  - `consultarCarta` en `src/lib/api.ts`;
  - la guía visual, adaptada a los tipos del contrato.
- **Configuración:** `DOMINIO_RAIZ` en `frontend/.env.example`, junto a `API_URL`.
- **Pruebas:**
  - Jest y Testing Library para los componentes;
  - Playwright en `frontend/e2e/` contra la API con la semilla;
  - Lighthouse CI con umbrales versionados;
  - la revisión de trazabilidad incluye los recorridos de Playwright.
- **CI:** trabajo `recorridos`, requerido por la imagen.
- **Documentación:** mediciones de EQ04 (LCP) y EQ13 (accesibilidad) en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- **Trazabilidad:** HU01, HU03, RF-01, RF-03, AC04, AC11, EQ04, EQ13, RC01, RC04 y ADR-006.
- **Fuera de alcance:**
  - carrito, cantidad, notas y pedido (avance 4);
  - búsqueda dentro de la carta (avance 8);
  - dominio y DNS comodín en Vercel (Sprint 3, EQ06);
  - subida de fotos y logotipo (avance 8);
  - la prueba observada con cinco personas de EQ13 (avance 9).
