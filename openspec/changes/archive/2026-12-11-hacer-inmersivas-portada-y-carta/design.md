# Design

Todas las piezas viven en el frontend, en la capa de presentación. Las pantallas usan los tokens de la guía visual de la carta (`/guia-visual`): `rotulo`, `cristal`, `rounded-foto`, las sombras y las curvas `ease-suave` y `ease-liquido`.

## Decisions

### 1. Portada oscura de platos recortados
`EscenaDePlatos` coloca diez fotos de la demostración recortadas con su transparencia. Cada plato tiene una profundidad: los lejanos son más pequeños, oscuros y desenfocados, y emergen de la oscuridad en turnos.
- **Puntero:** con `pointer: fine`, un cuadro de animación suaviza la posición y escribe variables CSS. Los platos se desplazan según su profundidad y una luz radial sigue al cursor.
- **Movimiento reducido:** sin escucha del puntero ni deriva; la escena queda quieta.
- **Descartado:** las capturas del panel y de la carta, que se leían como plantilla; un video de fondo, que pesa con datos móviles; WebGL, por peso y LCP.

### 2. Tipografía de la portada
Instrument Serif se declara en el módulo de la portada. Así `next/font` la precarga solo en el dominio raíz y la carta no la descarga.

### 3. Portada de la carta
El nombre del negocio es el `h1`. La foto, en la forma del tema, es la del primer plato que tenga una. Es la única que se pide con prioridad, así que las tarjetas ya no compiten por el LCP. Su entrada solo la desplaza: no cambia de opacidad ni de escala, para que Chrome la cuente desde el primer pintado.
- **Al bajar:** con `animation-timeline: scroll(root)`, el texto sube y se apaga mientras la foto se queda.
- **Descartado:**
  - mantener la cabecera anterior sobre la carta, que repetía el nombre y empujaba los platos;
  - alternar un plato por sección: cada foto nueva con otra proporción cuenta como un LCP más grande y lo llevaba a 9–13 s en Lighthouse móvil.

### 4. Cabecera y secciones
- **Cabecera:** una cápsula de cristal con un hilo que avanza con la lectura.
  - En el teléfono se retira a los 24 px con `inert`, y la cuenta pasa a la barra de secciones; así nunca hay dos botones «Tu cuenta» a la vista.
  - En el escritorio se queda y pasa a ser una franja sobre la carta.
- **Píldora líquida:** se arma con cuatro piezas que solo usan `transform`. Una capa con `clip-path` revela el nombre claro de la sección activa.
- **Descartado:** animar `left` y `width`, que recalcula la maquetación en cada cuadro.

### 5. Buscador en una hoja
Un botón flotante aparece después de 420 px y sube cuando aparece la barra del pedido. Abre un `<dialog>` modal:
- **sin texto:** las secciones con su foto;
- **con texto:** los resultados con foto, sección y precio, que abren la hoja del producto;
- **sin coincidencias:** un aviso y «Ver la carta completa».

Escape borra la búsqueda; con el campo vacío cierra la hoja. **Descartado:** el buscador fijo, que ocupaba la primera pantalla.

### 6. Tarjeta a hoja
`tarjetaAHoja` calcula 32 muestras con Web Animations: la hoja crece desde la foto de la tarjeta y su interior compensa la escala. Solo anima `transform` y `opacity`; las esquinas se dividen por la escala para no deformarse. Sin foto cargada o con movimiento reducido, la hoja sube como siempre.

### 7. Hojas solo en el navegador
`next/dynamic` sin servidor envuelve cada hoja en su propio `Suspense`. Antes, la primera apertura suspendía hasta el `Suspense` de la página, que mostraba el esqueleto y llevaba la carta al inicio.
