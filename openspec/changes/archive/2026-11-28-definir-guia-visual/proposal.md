# Proposal

## Why

La carta es lo primero que ve el comensal (HU01, HU03) y cada negocio necesita reconocerse en ella (HU02, RF-02) sin que su personalización vuelva ilegible el texto (AC11: accesibilidad de al menos 90 en Lighthouse; EQ13). Antes de construir la carta con datos (avances 2 y 3) hace falta una guía visual común: composición editorial fija, una identidad Venddy por defecto y un motor que acepte los colores de cada negocio con el contraste garantizado.

## What Changes

- Motor de temas en el módulo de catálogo, el primer módulo de negocio: paleta Venddy por defecto, seis paletas predefinidas y colores propios para fondo, marca y acento.
- Contraste de texto y controles según los umbrales del tema. El motor ajusta la luminosidad en OKLCH, conserva el tono, informa cada ajuste y separa la marca como relleno (botones, sección activa) de la marca como texto (títulos, precios).
- Opciones de estilo en catálogos cerrados: tipografía (editorial, moderna, clásica, redonda), forma de foto (arco, redondeada, recta) y estilo de fondo (liso, papel, foto con velo).
- API: `GET /api/v1/temas/paletas` y `POST /api/v1/temas/vista-previa`, primero en el contrato OpenAPI.
- Frontend nuevo en `frontend/` (Next.js 16, React 19, Tailwind CSS 4): tema aplicado como variables CSS, componentes base de la carta (rejilla, tarjeta, foto, precio, respaldo sin foto, agotado) y página `/guia-visual` con las paletas y un personalizador.
- Tipos del frontend generados desde el contrato OpenAPI.
- CI: trabajo del frontend (tipos, Biome, Jest y compilación); la trazabilidad también revisa las pruebas del frontend.

## Capabilities

### New Capabilities

- `tema-de-la-carta`: preferencias visuales del negocio, paletas, contraste garantizado, ajustes informados y vista previa por la API.
- `guia-visual-de-la-carta`: composición y componentes de la carta en el navegador, aplicación del tema y página de la guía visual.

### Modified Capabilities

- `integracion-continua`: las comprobaciones de cada cambio incluyen el frontend.

## Impact

- Backend: `backend/src/modulos/catalogo/` (dominio, aplicación, presentación, composición e índice), registro en `app.ts` y rutas nuevas en `openapi.yaml`.
- Frontend: carpeta `frontend/` con su propio `package-lock.json`, Biome y Jest.
- CI y pruebas: `.github/workflows/ci.yml` y la revisión de trazabilidad.
- Trazabilidad: HU01, HU02, HU03, RF-02, AC04 (LCP), AC05, AC11, EQ13, ADR-002, ADR-006, RC01 y RC02.
- Fuera de alcance: guardar el tema de cada negocio y servirlo con la carta (avance 2); subir logotipo, portada y fotos (avance 8); la carta conectada a datos reales (avance 3); pantallas del personal con la marca Venddy (avances 5 a 7).
