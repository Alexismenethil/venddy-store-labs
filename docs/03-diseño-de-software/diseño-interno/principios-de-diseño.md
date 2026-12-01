# SOLID en el diseño de Venddy

Ejemplos del backend, con la prueba que impide perder cada principio. Las rutas son relativas a `backend/`.

| Principio | Ejemplo concreto | Cómo se protege |
|---|---|---|
| S: responsabilidad única | `deltaDelAjuste` calcula el cambio de stock (dominio); `AdministrarExistencias` coordina bloqueo, clave y movimiento (aplicación); `RepositorioDeInventarioPrisma` escribe en PostgreSQL (infraestructura); `inventario.rutas.ts` traduce HTTP (presentación). | Pruebas unitarias del dominio sin base de datos (`tests/unidad/ajustes-de-existencia.test.ts`) y pruebas de integración de la ruta. |
| O: abierto/cerrado | La foto se guarda en disco o, en el Sprint 3, en R2 implementando `AlmacenDeFotos`; `GuardarFoto` no cambia. | `GuardarFoto` depende del puerto, no del adaptador. Las pruebas de fotos usan el adaptador real. |
| L: sustitución | `CartaEnCache` y `RepositorioDeCartaPrisma` cumplen el mismo `RepositorioDeCarta`: el caso de uso recibe cualquiera de los dos y obtiene la misma carta. | «Cambio visible en 20 segundos» y «con TTL 0 lee el catálogo en cada consulta» en `tests/unidad/catalogo/carta-en-cache.test.ts`. |
| I: interfaces específicas | Inventario expone a Catálogo solo `ConsultaDeExistencias` (`activas`, `tieneHistorial`), y a Pedidos solo `ReservaDeExistencias`. Ninguno ve los ajustes. | «Importación por la API pública» e «Importación interna de otro módulo» en `tests/arquitectura/dependencias.test.ts`. |
| D: inversión de dependencias | Los casos de uso reciben `UnidadDeTrabajo`, repositorios y puertos por constructor. El dominio y la aplicación no importan Express, Prisma ni `sharp`. | «Dominio importa un paquete externo» y «Aplicación importa infraestructura» en `tests/arquitectura/dependencias.test.ts`, que corre en cada cambio del CI. |

Los adaptadores remotos deben dar las mismas garantías que el original. Cambiar una clase por otra no demuestra transacciones, autorización ni concurrencia: por eso cada adaptador se prueba contra el servicio real que usa.
