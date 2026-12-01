# Tasks

## 1. Permisos y estaciones

- [x] 1.1 Escribir primero «Caja marca una comanda lista» y actualizar «Matriz de permisos completa». Sumar `cambiar-preparacion` a la caja y `consultar-clientes` al administrador, y mostrar todas las estaciones a la caja. Verificar con las pruebas de integración.
- [x] 1.2 Escribir primero «Bebidas solo en la barra». Agregar la Barra y sus bebidas a la semilla de ambos negocios y reasignar las secciones en cada corrida. Verificar con la prueba y sembrando la base de desarrollo.
- [x] 1.3 Actualizar la matriz de `01-actores.md`. Verificar que coincide con `acceso.ts`.

## 2. Ingreso y marco del panel

- [x] 2.1 Escribir primero los escenarios del ingreso. Crear el selector «¿Quién entra?» con búsqueda, teclado y última persona recordada. Verificar con `npm test`.
- [x] 2.2 Escribir primero «Panel según el rol», «Caja también ve la cocina» y los escenarios de navegación. Crear `MarcoDelPanel` con el menú lateral, la barra inferior, «Más» y `?seccion=`, y llevar Cocina y Caja dentro del marco. Verificar con `npm test` y en el navegador a 390 y 1280 px.

## 3. Inicio y reportes

- [x] 3.1 Escribir primero los escenarios de Inicio. Crear `src/componentes/inicio/` con ventas, tendencia, pedidos, turno y stock bajo. Verificar con `npm test` y en el navegador.
- [x] 3.2 Actualizar «Reporte sin ventas» y mostrar la tendencia de 14 días en el estado vacío. Verificar con `npm test`.

## 4. Cierre

- [x] 4.1 Ejecutar `openspec validate --all --strict`, `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`. Verificar que todo queda en verde y que la accesibilidad sigue en 90 o más.
