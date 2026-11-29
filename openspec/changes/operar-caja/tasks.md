# Tasks

## 1. Esquema y contratos

- [ ] 1.1 Crear `caja.prisma` con los modelos del turno, los movimientos, los cobros, sus pagos, las claves y el contador de notas, y sumar el cobro y la anulación a `Pedido`, `cantidadRetirada` a `LineaDePedido`, `RetiroDePedido`, `anulada` a `EstadoDeComanda` y el origen a `MovimientoDeExistencia`. Crear el cambio de esquema `caja_y_anulaciones` con los `CHECK`, el índice único parcial del turno abierto, los índices de cuentas y cobros, RLS forzado y los permisos de `venddy_app` sin DELETE. Verificar con «Tablas de negocio con RLS forzado» y aplicando el esquema sobre la base con datos de demostración.
- [ ] 1.2 Agregar `devolver` al contrato de `inventario`, con un movimiento `devolucion` por existencia, su origen y su autor. Verificar que «Mil reintentos concurrentes» y «Última unidad disputada» siguen en verde.
- [ ] 1.3 Exportar de `pedidos` los contratos `CuentasPorCobrar` y `CierreDePedidos`, y hacer que `estadoDelPedido` ignore las comandas anuladas. Verificar con pruebas unitarias, con las pruebas del avance 6 y con la revisión de arquitectura sin ciclos.

## 2. Turno de caja

- [ ] 2.1 Crear en `caja/dominio` `MedioDePago`, `validarPagos`, `efectivoEsperado`, `arqueo` y `numeroDeNota`. Verificar con pruebas unitarias de sumas, medios repetidos, efectivo insuficiente, diferencias y formato de la nota.
- [ ] 2.2 Escribir primero «Apertura del turno», «Turno ya abierto», «Turno sin permiso de caja», «Efectivo esperado del turno», «Retiro de efectivo registrado», «Retiro mayor que el efectivo», «Cierre con el arqueo cuadrado» y «Cierre con diferencia». Crear los casos de uso del turno, sus rutas con `exigirPermiso('turno-y-arqueo')` y su contrato. Verificar con las pruebas de integración.

## 3. Cobro y nota

- [ ] 3.1 Escribir primero «Cuentas por mesa», «Cobro en efectivo con vuelto», «Cobro mixto», «Pagos que no cuadran», «Importe cambiado antes de cobrar», «Pedidos de mesas distintas», «Pedido ya cobrado» y «Cobro con el turno cerrado». Crear `ConsultarCuentas` y `Cobrar`, sus rutas con `exigirPermiso('cobrar-y-anular')` y su contrato. Verificar con las pruebas de integración.
- [ ] 3.2 Escribir primero «Cobro repetido con la misma clave», «Mil reintentos del cobro» y «Cobro durante el cierre». Implementar la clave de cobro y el bloqueo del turno. Verificar que las pruebas concurrentes pasan en tres ejecuciones seguidas.
- [ ] 3.3 Escribir primero «Nota del cobro», «Número de nota correlativo por negocio», «Cobros del turno» y «Nota de otro negocio». Crear `ListarCobros` y `ConsultarNota` y su contrato. Verificar con las pruebas de integración.

## 4. Anulación y retiro

- [ ] 4.1 Escribir primero «Anulación con devolución de stock», «Anulación con una comanda lista», «Pedido cobrado sin anular», «Anulación sin permiso» y «Pedido anulado para el comensal». Crear `AnularPedido` con el bloqueo del pedido, su ruta y su contrato. Verificar con las pruebas de integración y con las existencias en PostgreSQL.
- [ ] 4.2 Escribir primero «Unidades retiradas de una línea», «Retiro de la última unidad», «Comanda anulada fuera del tablero», «Comanda vaciada por un retiro», «Comanda de un pedido anulado» y «Aviso al anular un pedido». Crear `RetirarUnidades`, su ruta y su contrato, y emitir `comanda:actualizada` después de confirmar. Verificar con las pruebas de integración y del canal.
- [ ] 4.3 Regenerar los tipos del frontend y actualizar `diseño-interno-de-modulos.md` con el módulo Caja, la anulación, el retiro y sus rutas. Verificar que la tabla de rutas coincide con `openapi.yaml`.

## 5. Web de la caja

- [ ] 5.1 Agregar `src/lib/api-de-caja.ts` y `src/lib/montos.ts`. Verificar en `tests/lib/` las cabeceras, la conversión de soles a céntimos y que un reintento del cobro conserva su `Idempotency-Key`.
- [ ] 5.2 Escribir primero «Apertura del turno en la web» y «Arqueo con diferencia en la web». Crear la barra del turno, la apertura, los movimientos y el cierre con arqueo según la guía visual. Verificar con `npm test`.
- [ ] 5.3 Escribir primero «Vuelto en efectivo» y «Cuenta nueva sin recargar» y, en Playwright, «Cobro mixto desde la web». Crear las cuentas, el detalle y la hoja de cobro. Verificar con `npm test` y `npm run e2e`.
- [ ] 5.4 Escribir primero «Nota reimpresa desde los cobros del turno», «Anulación con motivo desde la web» y «Unidades quitadas desde la web». Crear la nota de 80 mm con su impresión, los cobros del turno, la anulación y el retiro. Verificar con `npm test` y comparar en el navegador a 390 y 1280 px con Océano y carbón.
- [ ] 5.5 Escribir primero «Aviso de anulación en la cocina» y «Pedido anulado en Mis pedidos», actualizar «Panel según el rol» y conservar «Preparación entra a la cocina». Sumar el aviso a la cocina, el estado «Anulado» a «Mis pedidos» y la vista Caja al panel. Verificar con `npm test`.

## 6. Cierre

- [ ] 6.1 Registrar en `08-escenarios-atributos-calidad.md` el resultado de «Mil reintentos del cobro» y de «Cobro durante el cierre» como evidencia de EQ03. Verificar que muestran un cobro, una nota y ningún cobro fuera del arqueo.
- [ ] 6.2 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva y ejecutar `openspec validate --all --strict`, `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`. La carta debe conservar LCP ≤ 2,5 s y accesibilidad ≥ 0,9. Verificar que todo queda en verde.
