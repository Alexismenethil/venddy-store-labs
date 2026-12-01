# Design

## Context

El panel (`panel-del-personal.tsx`) decide la vista con un estado local y una fila de píldoras. Cocina y Caja dibujan su propia cabecera y reciben la navegación como propiedad. El ingreso (`ingreso-con-pin.tsx`) pinta una ficha por persona. La matriz de permisos está en `administracion/dominio/acceso.ts` y la visibilidad de estaciones en `RepositorioDeEstacionesPrisma.visibles`.

## Decisions

### 1. Marco del panel

`MarcoDelPanel` reúne la navegación de todos los roles:

| Ancho | Navegación |
|---|---|
| ≥ 1024 px | Menú lateral fijo de 17 rem: identidad del negocio, grupos (Hoy, Operación, Carta, Clientes y ventas, Negocio) y la persona con «Cerrar sesión» al pie. |
| < 1024 px | Barra superior con el negocio y la persona; barra inferior de cristal con hasta cuatro destinos y «Más», que abre una hoja con el resto agrupado. |

- La sección vive en `?seccion=` con `router.replace`, para que la recarga y el botón atrás funcionen sin llenar el historial.
- Cocina y Caja se dibujan dentro del marco sin su cabecera de página.
- Preparación no ve navegación: su pantalla es la cocina completa.

**Alternativa descartada:** rutas anidadas por sección (`/personal/reportes`). Cambiarían el proxy por subdominio y el ingreso para un beneficio que `?seccion=` ya da.

### 2. Selector del ingreso

- Un botón con la persona elegida abre un panel con un campo de búsqueda y una lista (`role="listbox"`).
- Las flechas mueven la opción activa (`aria-activedescendant`), Enter elige y Escape cierra.
- La última persona se guarda en `localStorage` (`venddy:personal:<subdominio>`), solo su id. Si esa persona ya no está activa, el selector queda vacío.
- La API de acceso no cambia: sigue sin exponer roles.

### 3. Inicio

Inicio compone lecturas que ya existen, en paralelo y con permiso de administrador:
- el reporte de hoy y el de 14 días;
- el tablero de cocina;
- el turno de caja;
- el inventario.

Cada bloque carga y falla por separado, con «Reintentar».
- **Stock bajo:** existencias activas con 5 unidades o menos.
- **Gráfico:** reutiliza el de Reportes, con la barra de hoy destacada.

**Alternativa descartada:** una ruta `GET /panel/resumen`. Duplicaría consultas de cuatro módulos y acoplaría `reportes` a cocina e inventario.

### 4. Caja con cocina

- `acceso.ts`: la caja suma `cambiar-preparacion`.
- `visibles()`: devuelve todas las estaciones activas a quien no es de preparación.
- El canal en tiempo real usa el mismo permiso, así que la caja también recibe las comandas al instante.

### 5. Barra en la semilla

- **Dulce Portal:** Cocina prepara crepes dulces, helados y salados; Barra prepara bebidas.
- **Café Alameda:** Barra prepara cafés, frappés y bebidas frías; Cocina prepara postres y sándwiches.
- Jorge atiende la barra en los dos negocios.
- Las bebidas nuevas usan fotos de la carpeta de demostración, o la inicial si no hay foto.
- La semilla reasigna las secciones de cada estación en cada corrida, para corregir las bases ya sembradas.

### 6. Reportes sin ventas

El estado vacío pide además el reporte de los últimos 14 días y dibuja su tendencia con el mismo `GraficoDeVentas`.

## Risks / Trade-offs

- **Más lecturas al entrar:** Inicio hace cinco lecturas al abrir. Todas usan índices revisados en el avance 9 y corren en paralelo.
- **Caja en la cocina:** la caja puede marcar listo cualquier comanda. Es la operación mínima de un turno de una persona, y el registro conserva quién lo hizo.
