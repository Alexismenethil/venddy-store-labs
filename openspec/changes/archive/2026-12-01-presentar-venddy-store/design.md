# Design

## Context

`src/app/page.tsx` es un componente de servidor en el dominio raíz. El proxy ya envía cada subdominio a su carta, así que la portada solo necesita armar los enlaces con el host de la visita.

## Decisions

### 1. Portada como componente de presentación
`componentes/portada/portada.tsx` recibe los enlaces de las cartas de ejemplo y no lee la petición, para poder probarla con Testing Library. `page.tsx` lee `host` y `x-forwarded-proto` con `headers()` y arma `https://<subdominio>.<host>` o `http://` en local.

### 2. Inmersión con HTML, CSS y fotos reales
- **Héroe:** un degradado de la marca con grano y un teléfono hecho con HTML que muestra la carta con las fotos de demostración.
- **Avisos flotantes:** pedido listo, cobro por Yape y ventas de la semana, con animaciones CSS que se apagan con `prefers-reduced-motion`.
- **Recursos:** sin librerías ni imágenes nuevas, solo los logos de pago y las fotos que ya existen.

### 3. Accesibilidad
- Un solo `h1` y secciones con encabezado.
- Imágenes decorativas con `alt=""`.
- Enlaces con nombre propio, como «Ver la carta de Dulce Portal».
