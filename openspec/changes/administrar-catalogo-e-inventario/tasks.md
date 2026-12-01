# Tasks

## 1. Esquema y contratos

- [ ] 1.1 Crear el cambio de esquema `catalogo_e_inventario`: `productos.version`, `existencias.activa`, y en `movimientos_de_existencia` `reserva_id` opcional, `nota`, `clave`, `huella`, `pedido_numero` y `autor`, con el relleno de los movimientos existentes, el `CHECK` por tipo, el índice único de la clave y el índice del historial. Verificar aplicándolo sobre una copia con datos del avance 7 y con «Tablas de negocio con RLS forzado».
- [ ] 1.2 Hacer que la reserva y la devolución usen solo existencias activas y guarden `pedido_numero` y `autor`, y exportar `ConsultaDeExistencias` desde `inventario`. Verificar que «Mil reintentos concurrentes», «Última unidad disputada» y «Anulación con devolución de stock» siguen en verde.
- [ ] 1.3 Crear Inventario antes que Catálogo en `app.ts` y pasarle la función que invalida la carta. Verificar con la revisión de arquitectura: módulos por su API pública, sin ciclos y archivos de hasta 300 líneas.

## 2. Catálogo en la API

- [ ] 2.1 Crear en `catalogo/dominio` `validarProducto`, `validarOrden` y la disponibilidad por stock en `armarCarta`. Verificar con pruebas unitarias de tamaños, precios, sabores, órdenes incompletos y toppings incluidos o adicionales en cero.
- [ ] 2.2 Escribir primero «Catálogo con lo oculto», «Catálogo sin permiso», «Sección nueva al final», «Secciones reordenadas», «Orden incompleto» y «Sección con productos sin eliminar». Crear `ConsultarCatalogo` y `AdministrarSecciones`, sus rutas con `exigirPermiso('configurar-catalogo-y-personal')` y su contrato. Verificar con las pruebas de integración.
- [ ] 2.3 Escribir primero «Producto nuevo con tamaños», «Producto sin tamaños», «Copa sin sabores asignados», «Tamaños conservados al editar», «Edición con datos viejos», «Producto agotado desde la administración», «Producto eliminado sin stock», «Producto con stock sin eliminar» y «Producto de otro negocio». Crear `AdministrarProductos` con la versión y la invalidación después de confirmar, sus rutas y su contrato. Verificar con las pruebas de integración.
- [ ] 2.4 Escribir primero «Topping nuevo con precio» y «Opción en uso sin eliminar». Crear `AdministrarOpciones`, sus rutas y su contrato. Verificar con las pruebas de integración.
- [ ] 2.5 Escribir primero «Producto sin stock en la carta», «Topping incluido sin stock» y «Topping adicional sin stock». Usar `ConsultaDeExistencias` al leer la carta. Verificar con las pruebas de integración y con «Cambio visible en 20 segundos» en verde.

## 3. Fotos y apariencia

- [ ] 3.1 Agregar `sharp` con versión exacta y crear `ProcesadorDeFotos`, `AlmacenDeFotos` con su adaptador en disco y la ruta `/fotos` con caché inmutable, `Cross-Origin-Resource-Policy: cross-origin` y fuera del límite por minuto. Sumar `DIRECTORIO_DE_FOTOS` y `URL_PUBLICA_DE_FOTOS` a la configuración, `.env.example`, `compose.yaml` y `.gitignore`. Verificar con «Ruta fuera del directorio de fotos».
- [ ] 3.2 Escribir primero «Foto de producto guardada», «Archivo que no es imagen», «Imagen con demasiados píxeles», «Foto de más de 8 MB», «Foto reemplazada» y «Foto de sabor cuadrada», con imágenes generadas en la prueba. Crear `GuardarFoto`, sus rutas con `express.raw` y su contrato. Verificar con las pruebas de integración y comprobando que el WebP guardado no trae metadatos.
- [ ] 3.3 Escribir primero «Tema guardado desde la administración» y «Fondo con foto sin foto guardada». Crear `GuardarTema`, la foto de fondo y su contrato. Verificar con las pruebas de integración.

## 4. Stock en la API

- [ ] 4.1 Crear en `inventario/dominio` `deltaDelAjuste` y la huella del ajuste. Verificar con pruebas unitarias de conteo, entrada, merma y merma mayor que lo actual.
- [ ] 4.2 Escribir primero «Stock controlado desde una cantidad», «Stock ya controlado», «Control desactivado con historial», «Ajuste sin permiso», «Lista del stock controlado» y «Existencia de otro negocio». Crear `ControlarExistencias`, sus rutas con `exigirPermiso('ajustar-stock')` y su contrato. Verificar con las pruebas de integración.
- [ ] 4.3 Escribir primero «Entrada de mercadería», «Conteo físico», «Merma mayor que el stock», «Ajuste reenviado con su clave», «Clave de ajuste con otro contenido» y «Mermas y pedidos simultáneos». Crear `AjustarExistencia` con el bloqueo de la fila y la clave en el movimiento. Verificar que las pruebas concurrentes pasan en tres ejecuciones seguidas.
- [ ] 4.4 Escribir primero «Historial con autor y origen». Crear `ConsultarMovimientos` con la paginación por id. Verificar con las pruebas de integración.
- [ ] 4.5 Regenerar los tipos del frontend y actualizar `diseño-interno-de-modulos.md` con la administración del catálogo, las fotos, el stock y sus rutas. Verificar que la tabla de rutas coincide con `openapi.yaml`.

## 5. Web del administrador

- [ ] 5.1 Agregar `src/lib/api-de-catalogo.ts`, `src/lib/api-de-inventario.ts` e `images.remotePatterns` desde `URL_PUBLICA_DE_FOTOS`. Verificar en `tests/lib/` las rutas, los céntimos, la subida binaria y que un reintento del ajuste conserva su `Idempotency-Key`.
- [ ] 5.2 Escribir primero «Sección movida desde la web», «Producto nuevo desde la web», «Producto cambiado en otra pantalla» y «Stock activado desde el editor» y, en Playwright, «Producto agotado desde la web». Crear la vista Carta con la lista y el editor según la guía visual. Verificar con `npm test` y `npm run e2e`.
- [ ] 5.3 Escribir primero «Foto recortada antes de subir». Crear el recortador con cámara, galería, arrastre y zoom, y la exportación WebP con respaldo JPEG. Verificar con `npm test` y en el navegador con una foto vertical y otra horizontal.
- [ ] 5.4 Escribir primero «Apariencia guardada desde la web». Mover el personalizador a `componentes/tema/` y sumar sabores, toppings y apariencia a la vista Carta. Verificar con `npm test` y que la guía visual se ve igual.
- [ ] 5.5 Escribir primero «Agotados en la vista Stock», «Una unidad menos con un toque», «Merma rechazada en la web» e «Historial en la web» y, en Playwright, «Conteo desde la web». Crear la vista Stock, la hoja de ajuste y el historial. Verificar con `npm test` y `npm run e2e`.
- [ ] 5.6 Actualizar «Panel según el rol», conservar «Preparación entra a la cocina» y sumar Carta y Stock al panel del administrador. Verificar con `npm test` y comparar Carta y Stock en el navegador a 390 y 1280 px con Océano y carbón.

## 6. Cierre

- [ ] 6.1 Registrar en `08-escenarios-atributos-calidad.md` el resultado de «Mermas y pedidos simultáneos» como evidencia de EQ03 y el de «Producto agotado desde la administración» como tiempo de RF-02. Verificar que muestran cero existencias negativas y el cambio en la siguiente consulta.
- [ ] 6.2 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva y ejecutar `openspec validate --all --strict`, `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`. La carta debe conservar LCP ≤ 2,5 s y accesibilidad ≥ 0,9. Verificar que todo queda en verde.
