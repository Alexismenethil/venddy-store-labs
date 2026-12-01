# Tasks

## 1. Esquema, semilla y configuración

- [x] 1.1 Crear los modelos Prisma de `pedidos` (mesas, pedidos, contadores_de_pedidos, lineas_de_pedido y claves_de_idempotencia) y de `inventario` (existencias, reservas y movimientos_de_existencia). Crear el cambio de esquema `pedidos_por_qr` con `CHECK`, índices, `aislar_por_negocio` y los permisos mínimos de `venddy_app`. Verificar con «Tablas de negocio con RLS forzado» y aplicando el esquema en una base nueva.
- [x] 1.2 Sembrar mesas con tokens de demostración (la base guarda solo su resumen) y existencias en ambos negocios, y dejar los tokens de prueba en `frontend/e2e/ayuda/mesas.ts`. Verificar con «Token guardado como resumen» y repitiendo la semilla sin errores.
- [x] 1.3 Escribir primero «Secreto de seguimiento en producción». Agregar `SECRETO_DE_SEGUIMIENTO` y `PEDIDOS_POR_MINUTO_POR_MESA` a `configuracion.ts`, `.env.example`, `compose.yaml` y el trabajo `recorridos`. Verificar que «Valores por defecto en desarrollo» sigue en verde.

## 2. Unidad de trabajo y mesa

- [x] 2.1 Crear `UnidadDeTrabajo` con el tipo opaco `Transaccion` en `compartido/aplicacion`, y `UnidadDeTrabajoPrisma` con `maxWait` y `timeout` explícitos. Verificar con una prueba de integración en la que un error revierte las escrituras de dos módulos.
- [x] 2.2 Escribir primero «Mesa reconocida» y «Token de mesa no válido». Crear el dominio de la mesa, `RepositorioDeMesas` en Prisma, `ResumidorSha256`, `VerificarMesaCasoUso` y la ruta `GET .../mesa`, con su contrato OpenAPI y el esquema `tokenDeMesa`. Verificar con las pruebas de integración y la revisión de arquitectura.

## 3. Registro del pedido

- [x] 3.1 Crear el dominio `Pedido` y `LineaDePedido`: valida todas las líneas, da cada motivo de rechazo y calcula precios y total sin efectos. Verificar con pruebas unitarias de cada motivo y del total.
- [x] 3.2 Crear `ConsultaDeOferta` en catálogo, y el módulo `inventario` con `ReservaDeExistencias`: orden por id, `UPDATE` con guarda y movimientos. Exportar ambos por sus `index.ts`. Verificar con pruebas de integración de la lectura dentro de la transacción y de la reserva.
- [x] 3.3 Escribir primero «Pedido registrado», «Precio enviado por el navegador», «Número correlativo por negocio», «Línea no disponible», «Sabores fuera de rango», «Reserva registrada» y «Stock insuficiente sin reserva parcial». Crear `RegistrarPedidoCasoUso`, el repositorio Prisma de pedidos y la ruta `POST .../pedidos` con su contrato (esquemas, problemas y `Location`), y regenerar los tipos del frontend. Verificar con `npm test` del backend.
- [x] 3.4 Escribir primero «Reintento con la misma clave», «Misma clave con otro contenido», «Clave de otro negocio», «Clave vencida» y «Pedido sin clave». Implementar la idempotencia con `claves_de_idempotencia` y la huella canónica. Verificar con las pruebas de integración.
- [x] 3.5 Escribir «Mil reintentos concurrentes» y «Última unidad disputada» contra PostgreSQL, con las comprobaciones SQL de EQ03. Verificar que pasan en tres ejecuciones seguidas.
- [x] 3.6 Escribir primero «Límite de pedidos de una mesa», «Aviso fallido sin perder el pedido» y «Sin aviso para un pedido rechazado». Agregar el límite por mesa y el aviso posterior con `NotificadorEnBitacora`. Verificar con las pruebas y que la bitácora no muestra tokens ni claves.

## 4. Seguimiento en la API

- [x] 4.1 Escribir primero «Estado con la clave de seguimiento» y «Clave de seguimiento ajena». Crear `FirmaDeSeguimientoHmac`, `ConsultarPedidoCasoUso` y la ruta `GET .../pedidos/{id}` con el esquema `claveDeSeguimiento`. Verificar con las pruebas de integración.
- [x] 4.2 Actualizar en `diseño-interno-de-modulos.md` las rutas, los pasos del registro y el árbol con `inventario`. Verificar que la tabla de rutas coincide con `openapi.yaml`.

## 5. Hoja y pedido en la web

- [x] 5.1 Agregar `verificarMesa`, `registrarPedido` y `consultarPedido` a `src/lib/api.ts`, con `NEXT_PUBLIC_API_URL` en el navegador. Verificar en `tests/lib/api.test.ts` las cabeceras, el 409, el 422 y el plazo.
- [x] 5.2 Escribir primero «Total de la hoja» y «Sabores requeridos», y mantener «Hoja con variantes». Ampliar la hoja de producto con tamaño, sabores, extras, cantidad, mensaje, total y «Agregar al pedido», según la guía visual. Verificar con `npm test`.
- [x] 5.3 Escribir primero «Barra del pedido» y, en Playwright, «Pedido conservado al recargar». Crear `PedidoDeLaPestana` con su persistencia, `BarraDelPedido` y `HojaDelPedido`. Verificar con `npm test` y `npm run e2e`.
- [x] 5.4 Escribir primero «Carta sin mesa» y, en Playwright, «Mesa desde el código QR» y «Código QR no válido». Crear `MesaDelQr` con la lectura del fragmento, la verificación y sus avisos. Verificar con `npm test` y `npm run e2e`.
- [x] 5.5 Escribir primero «Clave nueva al cambiar el pedido» y «Líneas rechazadas marcadas» y, en Playwright, «Reintento tras perder la respuesta». Implementar el envío con la clave por huella, el reintento y las líneas rechazadas. Verificar con `npm test` y `npm run e2e`.
- [x] 5.6 Escribir primero «Estado al reconectar» y, en Playwright, «Estado recuperado al recargar». Crear `MisPedidos`, con almacenamiento de 12 h y consultas al montar, en `online` y cada 25 s. Verificar con `npm test` y `npm run e2e`.

## 6. Medición y cierre

- [x] 6.1 Crear `backend/tests/carga/pedido.k6.js` con el doble del perfil y la ráfaga de reintentos, más las comprobaciones SQL. Registrar en `08-escenarios-atributos-calidad.md` EQ03 y el p95 de confirmar de EQ04, con fecha, entorno y commit. Verificar que los valores coinciden con los informes guardados en `fuera-del-repo/`.
- [x] 6.2 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva. Verificar que todos los escenarios tienen prueba y que `openspec validate --all --strict` pasa.
- [x] 6.3 Ejecutar `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`; la carta debe conservar LCP ≤ 2,5 s y accesibilidad ≥ 0,9. Verificar que todo queda en verde.

## Workflow follow-up

- Verificar el cambio con OpenSpec y archivarlo.
- Revisar el trabajo `recorridos` en GitHub Actions con los recorridos nuevos.
