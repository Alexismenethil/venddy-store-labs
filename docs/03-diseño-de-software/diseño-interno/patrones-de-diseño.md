# Patrones aplicados a Venddy

Cada patrón responde a un problema concreto de la API y tiene una prueba que lo demuestra. Las rutas son relativas a `backend/`.

| Patrón | Problema de Venddy | Dónde está | Prueba que lo demuestra |
|---|---|---|---|
| Repository | Las reglas de negocio no deben depender de Prisma ni de SQL. | Contratos en `aplicacion/` (`RepositorioDeCatalogo`, `RepositorioDeInventario`, `RepositorioDePedidos`); implementaciones en `infraestructura/*.prisma.ts`. | `tests/integracion/administracion-del-catalogo.test.ts` y `control-de-existencias.test.ts` usan los repositorios reales contra PostgreSQL. |
| Unit of Work | Pedido, reserva, comanda y clave se confirman juntos aunque los escriban módulos distintos (ADR-007). | `UnidadDeTrabajo` en `src/compartido/aplicacion/unidad-de-trabajo.ts`; `UnidadDeTrabajoPrisma` abre la transacción y fija `app.negocio_id` para RLS. | «revierte escrituras de pedidos e inventario y lee la oferta dentro de la transacción» en `tests/integracion/unidad-de-trabajo.test.ts`. |
| Decorator | La carta se lee mucho y cambia poco; el caso de uso no debe saber que hay caché (ADR-003). | `CartaEnCache` envuelve a `RepositorioDeCartaPrisma` con el mismo contrato `RepositorioDeCarta`. | «Consulta repetida desde la caché», «Invalidación por negocio» y «Consultas simultáneas sin caché» en `tests/unidad/catalogo/carta-en-cache.test.ts`. |
| Adapter | Cambiar el almacenamiento de fotos, el resumen de PIN o el canal de avisos sin tocar casos de uso. | `AlmacenDeFotosEnDisco` y `ProcesadorDeFotosSharp` (puertos `AlmacenDeFotos` y `ProcesadorDeFotos`); `ResumidorDePinScrypt`; `NotificadorSocketIo`. | «Foto de producto guardada» y «Ruta fuera del directorio de fotos» en `tests/integracion/fotos-del-catalogo.test.ts`. En el Sprint 3, R2 se suma como otro adaptador del mismo puerto. |
| Observer | La cocina se entera de un pedido sin que Pedidos conozca la pantalla, y solo después de confirmar (ADR-004). | `NotificadorDePedidos`; `NotificadorEnBitacora` y `NotificadorSocketIo` reciben `pedidoRegistrado` y `comandasActualizadas` después de confirmar. | «Aviso solo a la estación del pedido» y «Fallo del canal sin perder el cambio» en `tests/integracion/canal-de-cocina.test.ts`. |

Además:
- **Raíz de composición:** `src/app.ts` y cada `*.modulo.ts` crean las implementaciones y las pasan por constructor. Inventario recibe de `app.ts` la función que invalida la carta, así Inventario no importa Catálogo.
- **Idempotencia:** la clave con huella no es un patrón de diseño clásico. Es una regla del negocio que se resuelve con una restricción única en PostgreSQL. Está en `pedidos`, `caja` e `inventario`, y la prueban «Ajuste reenviado con su clave» y los mil reintentos de EQ03.

No se declaran Factory, Strategy u otros patrones por tener nombres parecidos: se necesitan colaboraciones y un problema concreto que los justifiquen.
