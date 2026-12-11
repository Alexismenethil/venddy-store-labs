# Proposal

## Why

La portada y la carta funcionaban, pero no se sentían como un producto cuidado:
- la portada no tenía tipografía propia ni carácter, y las capturas flotando no contaban nada;
- la carta abría con una cabecera y un buscador fijo que ocupaban la primera pantalla;
- las hojas aparecían sin relación con la tarjeta tocada;
- la primera vez que se abría una hoja, la carta se cambiaba por el esqueleto de carga y el comensal perdía su lugar.

Este avance cubre:
- **RF-01 / HU01:** la carta abre con el nombre del negocio y sus platos, y se recorre sin perder el lugar.
- **RF-03 / HU03:** el comensal busca y elige desde cualquier punto de la carta, sin volver arriba.
- **EQ13 / AC11:** buscar un plato queda a un toque, también con teclado y lector de pantalla.
- **EQ04:** una sola foto con prioridad en la carta para conservar el LCP móvil de 2,5 s o menos.

## What Changes

- **Portada de Venddy Store:**
  - una escena oscura de platos recortados que emergen de la oscuridad, con profundidad y una luz que siguen al puntero;
  - un titular en una serif editorial con el tipo de negocio que cambia;
  - fuera las capturas del panel y de la carta.
- **Portada de la carta:** el nombre del negocio, su primer plato con foto en la forma del tema y «Ver la carta».
- **Recorrido de la carta:**
  - una cabecera de cristal que en el teléfono se retira al bajar y deja la cuenta en la barra de secciones;
  - una píldora líquida que viaja entre las secciones.
- **Buscador en una hoja:** un botón flotante «Buscar en la carta» aparece al dejar atrás la portada y abre la búsqueda sin mover la carta.
- **Tarjeta a hoja:** la foto de la tarjeta crece hasta ser la hoja del producto.
- **Hojas solo en el navegador:** abrir una hoja por primera vez ya no cambia la carta por el esqueleto.

## Capabilities

### Modified Capabilities

- `portada-web`: escena oscura de platos que siguen al puntero.
- `carta-web`: portada de la carta y buscador en una hoja con botón flotante.

## Impact

- **Frontend:**
  - `src/componentes/portada/` con sus fotos recortadas en `public/portada/platos/`;
  - `src/componentes/carta/`, `src/lib/use-despues-de.ts` y `src/lib/tarjeta-a-hoja.ts`;
  - las pruebas de la portada y de la carta.
- **Fuera del alcance:** crear negocios desde la web. Hoy los negocios salen de la semilla; el operador de plataforma (RF-11 / HU11) se propone como el siguiente avance.
