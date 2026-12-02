# Proposal

## Why

La portada enlazaba las cartas de ejemplo. En producción esas cartas reciben pedidos de verdad, así que cualquier visitante podría enviar pedidos falsos a un negocio. Además, el primer diseño se leía como una plantilla: píldoras, brillos, tarjetas con íconos y números gigantes.

## What Changes

- **Sin enlaces a cartas:** la portada no enlaza ninguna carta ni pantalla de pedidos. El producto se muestra con capturas reales del sistema, solo como imágenes.
- **Ingreso al negocio:** el llamado principal pide el subdominio y lleva al panel del personal del negocio, `https://<subdominio>.venddy.store/personal`.
- **Diseño editorial:**
  - tipografía protagonista y líneas finas en lugar de cajas;
  - capturas del panel, la carta, la hoja de producto y el cobro;
  - un QR de mesa y las paletas de la carta.

## Capabilities

### Modified Capabilities

- `portada-web`: portada sin enlaces a cartas, con capturas reales e ingreso al negocio.

## Impact

- **Frontend:**
  - `src/componentes/portada/`;
  - `public/portada/` con cuatro capturas en WebP.
- **Pruebas:** `tests/portada/portada.test.tsx`.
