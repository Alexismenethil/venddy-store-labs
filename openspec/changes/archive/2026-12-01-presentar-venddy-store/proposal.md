# Proposal

## Why

`venddy.store` es lo primero que verá un dueño de negocio, y hoy muestra un título y un enlace a la guía visual. No cuenta qué hace Venddy ni cómo se usa, y tampoco deja probar una carta real.

Este avance cubre:
- **RF-01 / HU01:** cualquiera abre una carta de ejemplo desde la portada.
- **EQ13:** la portada se recorre con teclado y lector de pantalla.

## What Changes

- **Portada inmersiva:** titular, un teléfono con una carta viva de fotos reales y avisos flotantes de pedido, cobro y ventas.
- **Contenido:**
  - cómo funciona en tres pasos con íconos;
  - los módulos de Venddy con ícono;
  - los medios de pago con su logo;
  - las dos cartas de ejemplo con sus fotos y su enlace.
- **Enlaces de ejemplo:** se arman con el dominio de la visita, como `http://dulce-portal.localhost:3000` en local o `https://dulce-portal.venddy.store` en producción.

## Capabilities

### New Capabilities

- `portada-web`: portada pública de Venddy Store en el dominio raíz.

## Impact

- **Frontend:**
  - `src/app/page.tsx` lee el dominio de la visita;
  - `src/componentes/portada/` dibuja la portada;
  - sin dependencias nuevas.
- **Pruebas:** `tests/portada/portada.test.tsx`.
