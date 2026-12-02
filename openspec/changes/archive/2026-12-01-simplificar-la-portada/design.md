# Design

## Decisions

### 1. Un solo héroe
- **Texto:** el titular en Bricolage Grotesque, con la palabra que cambia en Playfair cursiva sobre un subrayado punteado.
- **Escena:** el escenario azul con el panel y un teléfono con isla, más tres fotos de productos inclinadas y una línea punteada sutil.
- **Ritmo:** todo cabe en la primera pantalla del escritorio.

### 2. Palabra que cambia
`PalabraQueCambia` rota cada 2,4 s con un fundido vertical.
- **Accesibilidad:** la palabra animada lleva `aria-hidden`, y el `h1` incluye una versión fija y oculta: «Que tu negocio de comida venda más».
- **Movimiento reducido:** con `prefers-reduced-motion` no rota.

### 3. Diálogo de ingreso
`IngresoAlNegocio` vive en un `<dialog>` modal que se abre desde el botón del héroe y desde «Ingresar» en la cabecera.
- **Escape:** lo cierra.
- **Foco:** al abrir va al campo.
