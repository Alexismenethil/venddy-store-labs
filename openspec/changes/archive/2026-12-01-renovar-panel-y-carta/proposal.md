# Proposal

## Why

Venddy ya opera de punta a punta, pero todavía no se siente como la versión mejorada que promete:
- la carta no tiene buscador, y con muchas secciones encontrar un producto cuesta;
- la foto en arco pesa en la carta; la forma redondeada se lee más limpia y actual;
- en la caja, los medios de pago son trazos parecidos entre sí, cuando Yape, Plin, la tarjeta o el efectivo se reconocen al instante por su imagen;
- el panel muestra números sueltos y un solo gráfico: faltan indicadores con su variación, horas pico, medios y productos con imagen;
- la lista de clientes trae hasta 500 filas y las ordena en memoria;
- la base de demostración no tiene historial, así que los gráficos se ven vacíos.

Este avance cubre:
- **RF-01 / HU01:** el comensal encuentra un producto escribiendo su nombre.
- **RF-09 / HU09:** la caja elige el medio de pago por su imagen.
- **RF-10 / HU10 / EQ08:** el administrador lee el negocio en un tablero con tendencias, y los clientes llegan por páginas desde la base.
- **EQ13:** buscador, gráficos y logos conservan la accesibilidad (≥ 90 en Lighthouse).

## What Changes

- **Carta:**
  - buscador que filtra por nombre o descripción, sin tildes ni mayúsculas, con estado sin resultados;
  - la forma `redondeada` pasa a ser la de todo negocio sin preferencia.
- **Hojas y botones:** acciones principales con ícono y texto: agregar, continuar, enviar, cobrar, abrir y cerrar.
- **Caja:** cada medio de pago muestra su logo o su imagen, también en la nota, los cobros del turno y los reportes.
- **Clientes:**
  - la API responde por páginas (`pagina`, `tamano`) leídas y contadas en la base;
  - suma los tres clientes destacados;
  - la web pasa de página con Anterior y Siguiente.
- **Reportes de ventas:**
  - cada producto vendido trae su foto;
  - la referencia sigue el calendario: semana, mes o año anterior;
  - el rango llega a un año.
- **Panel:**
  - Inicio con indicadores (ventas, pedidos, ticket y clientes) con su variación y su curva, tendencia de 14 días, horas pico, medios con logo y productos con foto;
  - Reportes por escala: Diario, Semanal, Mensual y Anual con flechas, y Rango;
  - en Reportes: horas de más venta, una dona de medios con logo y productos con foto y barra.
- **Semilla:** `npm run semilla` agrega 35 días de ventas ficticias por negocio, con clientes de prueba, una sola vez.
- **Verificación:** `scripts/verificar-sprint-2.sh` suma TypeScript y Biome de las dos aplicaciones.

## Capabilities

### New Capabilities

- `datos-de-demostracion`: historial de ventas ficticio para la base local.

### Modified Capabilities

- `carta-web`: buscador de la carta.
- `tema-de-la-carta`: forma redondeada por defecto.
- `caja-web`: medios de pago con su logo.
- `clientes-del-negocio`: lista por páginas y clientes destacados.
- `clientes-web`: paginación en el panel.
- `reportes-de-ventas`: foto de los productos vendidos, referencia por calendario y rango de un año.
- `reportes-web`: escalas con flechas, año por meses, horas de más venta, dona de medios y productos con foto.
- `personal-web`: Inicio con indicadores y gráficos.

## Impact

- **Backend:**
  - `catalogo/dominio/tema`: forma por defecto;
  - `fidelidad`: lista paginada;
  - `pedidos`: indicadores por cliente, destacados y foto del producto vendido;
  - un cambio de esquema con el índice de clientes por última visita;
  - `prisma/historial-de-demostracion.ts`;
  - OpenAPI.
- **Frontend:**
  - `carta/`: buscador;
  - `caja/medios-de-pago`: logos en `public/pagos/`;
  - `inicio/` y `reportes/`: gráficos SVG propios, sin librerías nuevas;
  - `clientes/`: paginación.
- **Pruebas:** un escenario, una prueba, en Jest backend y web.
- **Script:** `scripts/verificar-sprint-2.sh`.
