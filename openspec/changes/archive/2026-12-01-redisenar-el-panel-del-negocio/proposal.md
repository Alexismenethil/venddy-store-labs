# Proposal

## Why

El panel del personal funciona, pero no se siente como un producto terminado:
- el ingreso pone a todo el personal en fichas, y con muchas personas la pantalla se llena de nombres;
- el administrador entra a la cocina y ve ocho píldoras sueltas, igual que cualquier puesto;
- en el teléfono no tiene un inicio que le diga cómo va el día;
- la caja no puede abrir la cocina, aunque en un turno de una sola persona es quien prepara y entrega;
- en la semilla, la barra recibe helados y postres;
- un reporte sin ventas no dibuja ningún gráfico.

Este avance cubre:
- **AC02 / EQ02:** la matriz de permisos suma «cambiar la preparación» a la caja y `consultar-clientes` al administrador.
- **RF-06 / HU06:** cada estación recibe solo lo suyo; la barra, solo bebidas.
- **RF-10 / HU10:** el administrador ve la tendencia del negocio aun en un día sin ventas.
- **EQ13:** la navegación nueva conserva la accesibilidad (≥ 90 en Lighthouse).

## What Changes

- **Ingreso:** un selector «¿Quién entra?» con búsqueda y teclado, que recuerda en el dispositivo a la última persona; el teclado de PIN se mantiene.
- **Panel del administrador:**
  - menú lateral agrupado en el escritorio;
  - barra inferior con «Más» en el teléfono;
  - la sección queda en la dirección y sobrevive a la recarga;
  - entra a Inicio: ventas de hoy contra su referencia, tendencia de 14 días, pedidos en curso, turno de caja y stock bajo.
- **Caja:** Caja y Cocina en su panel; ve todas las estaciones y puede marcar listo y entregar.
- **Reportes:** un período sin ventas lo explica y muestra la tendencia de los últimos 14 días.
- **Semilla:** Barra en los dos negocios de ejemplo, solo con bebidas; la cocina prepara crepes, helados, postres y salados.

## Capabilities

### Modified Capabilities

- `personal-web`: ingreso con selector, panel según el rol, navegación e Inicio.
- `permisos-del-personal`: matriz con siete operaciones.
- `reportes-web`: período sin ventas con tendencia.
- `estaciones-de-cocina`: bebidas solo en la barra de la semilla.

## Impact

- **Backend:**
  - `administracion/dominio/acceso.ts`: la caja cambia la preparación;
  - `pedidos`: la caja ve todas las estaciones;
  - semilla: Barra en ambos negocios con bebidas nuevas.
- **Frontend:**
  - `src/componentes/personal/`: selector del ingreso, marco del panel y navegación;
  - `src/componentes/inicio/`: el Inicio del administrador;
  - la vista Reportes y las vistas Cocina y Caja dentro del marco.
- **Documentación:** la matriz de `01-actores.md`.
- **Trazabilidad:** RF-06, RF-10; HU06, HU10; AC02; EQ02, EQ13.
- **Fuera de alcance:** temas oscuros propios del panel y atajos de teclado globales.
