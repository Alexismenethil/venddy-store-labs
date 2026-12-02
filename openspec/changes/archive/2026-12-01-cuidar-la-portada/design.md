# Design

## Decisions

### 1. Capturas reales en lugar de maquetas
- **Generación:** las capturas salen de la app local con Playwright a doble densidad y se guardan en WebP (unos 240 KB en total).
- **Datos:** son de los negocios ficticios de la semilla.
- **Uso:** son imágenes con texto alternativo y nunca enlaces.

### 2. Ingreso al negocio
`IngresoAlNegocio` arma `protocolo//<subdominio>.<host>/personal` con la ubicación de la visita y navega con `window.location.assign`. La navegación se inyecta para probarla.

### 3. Lenguaje visual
- **Tipografía:** Playfair Display en titulares e Inter en el texto.
- **Color:** papel, tinta y el azul de Venddy, con el menta solo en detalles.
- **Estructura:** líneas finas, un escenario azul para las capturas y ningún brillo, píldora ni tarjeta de íconos.
