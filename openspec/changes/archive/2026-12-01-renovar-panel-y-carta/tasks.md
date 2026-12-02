# Tasks

## 1. Backend

- [x] 1.1 Escribir primero «Preferencias vacías» y «Elección parcial del negocio» con `redondeada` y cambiar `resolverTema`. Verificar con las pruebas del tema.
- [x] 1.2 Escribir primero «Productos vendidos con su foto» y sumar `foto` al ranking, al contrato y a OpenAPI. Verificar con las pruebas de reportes y de contrato.
- [x] 1.3 Escribir primero «Clientes por páginas» y «Página de clientes no válida». Paginar la lista en la base, calcular indicadores solo de la página, sumar destacados y frecuentes en SQL, agregar el índice y actualizar OpenAPI. Verificar con las pruebas de clientes.
- [x] 1.4 Escribir primero los escenarios del historial y crear `prisma/historial-de-demostracion.ts`, llamado desde `npm run semilla`. Verificar con la prueba y sembrando la base de desarrollo.
- [x] 1.5 Escribir primero «Mes comparado con el anterior», «Año comparado con el anterior» y «Rango de más de un año». Cambiar `referenciaDe` al calendario y el máximo a 366 días. Verificar con las pruebas de reportes.

## 2. Carta y caja

- [x] 2.1 Escribir primero «Buscar en la carta» y «Búsqueda sin resultados en la carta». Crear el buscador de la carta. Verificar con `npm test` y en el navegador.
- [x] 2.2 Escribir primero «Medios de pago con su logo». Copiar los logos a `public/pagos/` y crear `LogoDeMedio`; usarlo en el cobro, la nota y los cobros del turno. Verificar con `npm test`.
- [x] 2.3 Poner ícono y texto en las acciones principales de las hojas de la carta, el pedido y la caja. Verificar en el navegador a 390 y 1280 px.

## 3. Panel

- [x] 3.1 Escribir primero «Inicio con indicadores y gráficos». Rehacer Inicio con indicadores, curvas mínimas, tendencia, horas pico, medios y productos. Verificar con `npm test` y en el navegador.
- [x] 3.2 Escribir primero «Período elegido con un toque», «Mes anterior con la flecha», «Año por meses», «Medios y productos con imagen» y «Horas de más venta». Rehacer el selector de período y llevar la dona, las horas y los productos a Reportes. Verificar con `npm test`.
- [x] 3.3 Escribir primero «Clientes por páginas en el panel» y paginar Clientes. Verificar con `npm test`.

## 4. Cierre

- [x] 4.1 Sumar TypeScript y Biome a `scripts/verificar-sprint-2.sh`. Ejecutar `openspec validate --all --strict` y `npm run verificar` en backend y frontend. Borrar los temporales. Verificar que todo queda en verde y que el repo queda limpio.
