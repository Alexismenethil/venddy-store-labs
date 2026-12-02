# Design

## Context

La carta, la caja y el panel ya cubren el recorrido completo. Lo que falta es lectura: encontrar un producto, reconocer un medio de pago y ver el negocio de un vistazo. El reporte de ventas ya trae lo necesario para el tablero (`porDia`, `porHora`, `mediosDePago`, `productos` y `referencia`). La lista de clientes, en cambio, lee hasta 500 filas y las ordena en memoria. Y como la semilla no tiene ventas, todos los gráficos se ven vacíos.

## Goals / Non-Goals

**Goals:**
- buscador en la carta;
- forma redondeada por defecto;
- logos de pago;
- clientes paginados en la base;
- tablero con indicadores y gráficos accesibles;
- historial ficticio de ventas;
- verificación completa en un solo script.

**Non-Goals:**
- búsqueda en el servidor: la carta ya llega completa y cacheada;
- librerías de gráficos;
- cambiar los medios de pago que acepta la API.

## Decisions

### 1. Buscador en el cliente
La carta pública ya está en memoria. El filtro normaliza con `NFD` y quita las marcas diacríticas, para que «limon» encuentre «limón».
- Con texto, la rejilla de resultados reemplaza las secciones.
- Un `role="status"` anuncia cuántos productos encontró.
- La búsqueda no cambia la URL: la hoja de producto sigue usando `?producto=`.

Se descartó un endpoint de búsqueda: sería un viaje más por cada tecla, sin ganancia para cartas de decenas de productos.

### 2. Forma redondeada por defecto
`resolverTema` usa `redondeada` para todo negocio sin preferencia. Un negocio que ya eligió `arco` lo conserva, porque es su preferencia guardada.

### 3. Logos de pago como archivos estáticos
`public/pagos/` guarda Yape, Plin y efectivo en WebP, y tarjeta y transferencia como SVG propios. `MEDIOS` pasa de trazos a la ruta de su imagen. Un único `LogoDeMedio` (`<img alt="">`, decorativo) se usa en:
- la hoja de cobro;
- la nota;
- los cobros del turno;
- Reportes e Inicio.

### 4. Clientes paginados en la base
- **Lista:** `fidelidad` lee la página con `skip`/`take`, ordenada por `ultimo_ingreso_en DESC, id`, y cuenta con el mismo filtro. Un cambio de esquema agrega el índice `(negocio_id, ultimo_ingreso_en DESC)`.
- **Contrato `PedidosDeClientes` de pedidos:**
  - `indicadores(tx, desde, clienteIds)` calcula solo los de la página;
  - `destacados(tx, desde, limite)` devuelve los que más pedidos hicieron en 30 días;
  - `frecuentes(tx, desde)` los cuenta en SQL.
- **Validación:** `pagina` y `tamano` se validan en la ruta y responden 400 con `solicitud-invalida`.

Se descartó el orden por pedidos recientes en la base: exigiría unir tablas de dos módulos.

### 5. Foto del producto vendido
`lineas_de_pedido.foto` guarda la foto con la que se pidió. El ranking toma la más reciente con `array_agg(... ORDER BY cobrado_en DESC) FILTER (WHERE foto IS NOT NULL)`, sin depender del catálogo.

### 6. Gráficos SVG propios
Cada gráfico es un componente de presentación con su tabla `sr-only` y un nombre accesible:
- área de ventas por día con línea de 2 px, puntos al pasar el cursor y tooltip;
- barras por hora con la hora pico en el color de acento;
- curvas mínimas (sparklines) en cada indicador;
- barras horizontales para medios y productos.

Los colores salen de los tokens del panel. Cada cifra lleva texto, de modo que el color nunca va solo.

Inicio pide en paralelo:
- el reporte de hoy (indicadores y referencia);
- el de 14 días (tendencia, horas, medios y productos);
- los clientes (nuevos);
- la cocina, la caja y el inventario.

### 7. Historial de demostración
`prisma/historial-de-demostracion.ts` corre solo desde `npm run semilla`, después de `sembrar`. Las pruebas de semilla y el ensayo de carga no cambian.
- **Idempotencia:** IDs fijos con `idFijo`. Si ya existe el turno del primer día, no hace nada.
- **Datos:** usa un generador con semilla fija, así cada corrida da los mismos datos. Usa los productos y las estaciones de cada negocio.
- **Numeración:** continúa los contadores de pedidos y notas para no chocar con pedidos reales de la base local.
- **Clientes:** crea clientes `local` con correo `.test`, entre ellos las tres cuentas de prueba de la carta.

### 8. Escalas y referencia por calendario
Reportes elige una escala y un trozo: día, semana de lunes a domingo, mes o año, y avanza o retrocede con flechas. El período en curso llega hasta hoy, porque la API no acepta fechas futuras.
- El año se pide en una sola consulta de hasta 366 días, y la web agrupa `porDia` por mes.
- `referenciaDe` compara hasta 7 días con la semana anterior, hasta 31 días con el mes anterior y más días con el año anterior.
- Si el rango termina un fin de mes, la referencia también termina el fin de su mes.

### 9. Verificación completa
`scripts/verificar-sprint-2.sh` suma `npm run typecheck` y `npm run lint` de backend y frontend, de modo que el resumen también cubre la calidad estática. No compila la web: el script corre con la web compilada sirviendo en el puerto 3000, y compilar encima la dejaría a medias.

## Risks / Trade-offs

- **[Orden de clientes]** pasa de «pedidos recientes» a «último ingreso». Los destacados conservan el ranking por pedidos.
- **[Historial y numeración]** en una base local con pedidos, los del historial reciben números posteriores a los de hoy. Es un efecto solo de demostración.
- **[Logos de marcas]** se usan para nombrar el medio aceptado, como en cualquier punto de venta, y nunca como marca del producto.
