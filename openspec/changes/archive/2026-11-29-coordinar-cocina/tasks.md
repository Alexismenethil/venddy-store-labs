# Tasks

## 1. Esquema, semilla y contratos

- [x] 1.1 Agregar a `pedidos.prisma` el enum `EstadoDeComanda`, los modelos `Estacion`, `SeccionEnEstacion`, `PersonalEnEstacion` y `Comanda`, y `estacionId` y `foto` en `LineaDePedido`. Crear el cambio de esquema `cocina_por_estaciones` con RLS forzado, `aislar_por_negocio`, el índice único `(negocio_id, lower(nombre))`, los índices del tablero, los permisos de `venddy_app` (DELETE solo en `personal_en_estacion`) y los datos existentes en «Cocina». Verificar con «Tablas de negocio con RLS forzado» y aplicando el esquema sobre la base con pedidos de demostración.
- [x] 1.2 Sembrar Barra en Dulce Portal con Helados y Bebidas, a Jorge de preparación con un PIN de prueba, a María en Cocina y a Jorge en Barra, y dejar sus PIN en `frontend/e2e/ayuda/personal.ts`. Verificar repitiendo la semilla sin errores.
- [x] 1.3 Agregar `seccionId` y `foto` a la oferta de `catalogo` y crear `ConsultaDeSecciones`. Verificar que las pruebas de los avances 2 a 5 y la revisión de arquitectura siguen en verde.

## 2. Estaciones y comandas

- [x] 2.1 Crear en `pedidos/dominio` la estación principal, los cambios de la comanda y `estadoDelPedido`. Verificar con pruebas unitarias de cada fila de la tabla de estados.
- [x] 2.2 Escribir primero «Pedido repartido entre dos estaciones», «Reintento sin comandas repetidas», «Pedido rechazado sin comandas» y «Sección sin estación». Repartir las líneas en `RegistrarPedidoCasoUso` dentro de su transacción. Verificar con las pruebas de integración y con «Mil reintentos concurrentes».
- [x] 2.3 Escribir primero «Lista de estaciones», «Alta de estación», «Nombre de estación repetido», «Sección movida a otra estación», «Personal asignado a una estación», «Sección de otro negocio sin asignar» y «Estación en uso sin desactivar». Crear `AdministrarEstaciones`, sus rutas con `exigirPermiso('configurar-catalogo-y-personal')` y su contrato. Verificar con las pruebas de integración.

## 3. Tablero y estados

- [x] 3.1 Escribir primero «Tablero de las estaciones asignadas», «Administrador con todas las estaciones», «Caja sin tablero» y «Comanda vista pasa a preparación». Crear `ConsultarTablero` y `MarcarComandasVistas`, las rutas `cocina` y `cocina/vistas` con `exigirPermiso('cambiar-preparacion')`, y su contrato. Verificar con las pruebas de integración.
- [x] 3.2 Escribir primero «Pedido listo con todas sus comandas», «Comanda devuelta a la cola», «Comanda de otra estación», «Comanda de un pedido entregado», «Pedido entregado desde el despacho», «Entrega antes de estar listo» y «Pedido listo para el comensal». Crear `CambiarComanda` y `EntregarPedido` con el bloqueo `FOR UPDATE` del pedido. Verificar con las pruebas de integración.
- [x] 3.3 Escribir primero «Dos estaciones terminan a la vez» con 20 rondas de marcas simultáneas. Verificar que pasa en tres ejecuciones seguidas.

## 4. Avisos en tiempo real

- [x] 4.1 Crear el canal Socket.IO en `compartido/infraestructura/tiempo-real.ts`, adjuntarlo en `servidor.ts` y cerrarlo en el apagado ordenado. Escribir primero «Conexión de la cocina», «Conexión con una sesión revocada» y «Conexión de caja rechazada», con la autorización que arma la raíz de composición. Verificar con un servidor HTTP real y `socket.io-client`.
- [x] 4.2 Escribir primero «Aviso solo a la estación del pedido», «Aviso al cambiar una comanda» y «Fallo del canal sin perder el cambio». Crear `NotificadorSocketIo` y emitir después de confirmar. Verificar con las pruebas y con «Aviso fallido sin perder el pedido».
- [x] 4.3 Escribir primero «Pantalla desconectada al revocar» y «Estación nueva sin reconectar». Implementar la revisión de conexiones cada 30 s con el intervalo inyectable. Verificar las pruebas y que la bitácora no muestra tokens.
- [x] 4.4 Regenerar los tipos del frontend y actualizar `diseño-interno-de-modulos.md` con estaciones, comandas, rutas y avisos. Verificar que la tabla de rutas coincide con `openapi.yaml`.

## 5. Web de la cocina

- [x] 5.1 Agregar a `src/lib/api.ts` las funciones de estaciones y cocina, y crear `src/lib/canal-de-cocina.ts` con la sesión en `auth`. Verificar en `tests/lib/api.test.ts` las cabeceras y que ningún componente de `carta` o `pedido` importa el canal.
- [x] 5.2 Escribir primero «Listo con deshacer» y «Entrega desde el despacho» y, en Playwright, «Comanda nueva en la cocina». Crear la cola, la comanda, el despacho y el aviso para deshacer según la guía visual. Verificar con `npm test` y `npm run e2e`, y comparar en el navegador a 390 y 1280 px con Océano y carbón.
- [x] 5.3 Escribir primero «Relectura al reconectar», «Sonido al llegar una comanda» y «Demora resaltada en la comanda» y, en Playwright, «Comanda perdida visible en 30 s». Implementar la relectura de respaldo, las vistas, el estado del canal, el sonido y la pantalla encendida. Verificar con `npm test` y `npm run e2e`.
- [x] 5.4 Escribir primero «Sección asignada desde la web» y «Preparación entra a la cocina», y actualizar «Panel según el rol». Crear la sección Estaciones y llevar a preparación directo a la cocina. Verificar con `npm test`.

## 6. Cierre

- [x] 6.1 Ejecutar «Comanda perdida visible en 30 s» tres veces y registrar en `08-escenarios-atributos-calidad.md` la espera medida y `vistaEn - creadaEn` de cada comanda. Verificar que las tres quedan en 30 s o menos.
- [x] 6.2 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva y ejecutar `openspec validate --all --strict`, `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`. La carta debe conservar LCP ≤ 2,5 s y accesibilidad ≥ 0,9. Verificar que todo queda en verde.
