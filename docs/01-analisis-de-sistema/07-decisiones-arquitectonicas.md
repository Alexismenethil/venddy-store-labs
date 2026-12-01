# Decisiones arquitectónicas

**Selección única:** monolito modular como estilo y **Clean Architecture** como enfoque.

| ID | Decisión | Driver | Justificación y efecto |
|---|---|---|---|
| ADR-001 | Monolito modular | DA04, DA06 | Los módulos de negocio se ejecutan en una API. La operación se simplifica y una caída del proceso afecta a toda la API. |
| ADR-002 | Clean Architecture | DA04, AC05, RC14 | Dominio y Aplicación independientes; Presentación/Infraestructura dependen del núcleo. |
| ADR-003 | Caché de carta por negocio | DA01, DA02, DA06 | TTL de 20 s en RAM e invalidación, sin Redis con una sola instancia; PostgreSQL confirma precio y stock. |
| ADR-004 | Contratos, transacciones y eventos | DA02–04 | Pedido y reserva coherentes; idempotencia; avisos posteriores a confirmar. |
| ADR-005 | Permisos y aislamiento por empresa | DA01, DA03 | Empresa por subdominio, autorización backend, RLS y salas acotadas. |
| ADR-006 | Web separada de API | DA03, DA05 | Next.js/React usa REST; Socket.IO comunica cambios; reconexión recupera estado persistido. |
| ADR-007 | Unidad de trabajo entre módulos | DA02, DA04 | Cada módulo escribe solo sus tablas; el caso de uso abre la transacción por un contrato. |

Clean Architecture permite explicar de forma explícita qué reglas pertenecen al negocio, qué coordina un caso de uso y qué detalles pertenecen a la interfaz o la persistencia. Coincide con las cuatro responsabilidades trabajadas en el laboratorio y con la demostración existente.

El monolito modular conserva transacciones y operación de una API. Los microservicios introducirían despliegues y coordinación distribuida sin una necesidad de independencia demostrada. Los módulos colaboran por contratos y no acceden al repositorio interno de otro módulo. La modularidad no garantiza capacidad ni continuidad ante la caída de la única instancia.

[Estilo](../02-arquitectura-software/estilo-arquitectonico.md) · [Enfoque](../02-arquitectura-software/enfoque-aquitectonico.md) · [Almacenamiento](../02-arquitectura-software/arquitectura-inicial.md#datos-y-recuperación).

## Decisiones en el código y en las pruebas

Al cierre del Sprint 2, cada decisión tiene código que la aplica y escenarios que fallan si se rompe. Las mediciones están en [escenarios de calidad](08-escenarios-atributos-calidad.md).

| ID | Dónde se aplica | Escenarios que la prueban | Medición |
|---|---|---|---|
| ADR-001 | Siete módulos en `backend/src/modulos/`. La colaboración entre módulos usa sus interfaces públicas en `index.ts`. | «Importación interna de otro módulo», «Revisión del código actual» | EQ05: 0 dependencias prohibidas y ningún archivo de más de 300 líneas. |
| ADR-002 | `dominio`, `aplicacion`, `infraestructura` y `presentacion` en cada módulo. | «Dominio importa un paquete externo», «Archivo extenso» | EQ05, en cada ejecución del CI. |
| ADR-003 | `CartaEnCache` envuelve al repositorio de la carta: 20 s, una sola lectura por negocio, invalidación después de confirmar y `ETag`. | «Cambio visible en 20 segundos», «Invalidación por negocio», «Carta revalidada con ETag», «Producto agotado desde la administración» | EQ04: carta con y sin caché por escalones (avance 9); RF-02 visible en la siguiente consulta (avance 8). |
| ADR-004 | Clave de idempotencia con huella, transacción única y avisos después de confirmar. | «Mil reintentos concurrentes», «Última unidad disputada», «Mil reintentos del cobro», «Fallo del canal sin perder el cambio» | EQ03: 1 000 reintentos, un pedido y un cobro. |
| ADR-005 | RLS forzado con `app.negocio_id`, `exigirPermiso` por operación y salas de Socket.IO por estación. | «Tablas de negocio con RLS forzado», «Acceso cruzado rechazado», «Producto de otro negocio», «Catálogo sin permiso», «Operación repetida tras revocar» | EQ01: 0 accesos cruzados. EQ02: matriz completa y 0 operaciones tras revocar. |
| ADR-006 | Next.js consume la API por REST; Socket.IO avisa y la pantalla relee cada 25 s. | «Carta en su subdominio», «Comanda perdida visible en 30 s», «Umbrales de Lighthouse» | EQ04 (LCP), EQ12 y EQ13 (accesibilidad). |
| ADR-007 | `UnidadDeTrabajo` comparte la transacción; cada módulo escribe solo sus tablas por contrato. | «Mermas y pedidos simultáneos», «Cobro durante el cierre» | EQ03: cero stock negativo y cero cambios parciales con operaciones simultáneas. |
