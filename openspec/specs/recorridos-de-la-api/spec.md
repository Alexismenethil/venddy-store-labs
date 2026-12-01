# recorridos-de-la-api Specification

## Purpose

Probar la API en marcha desde fuera, con los recorridos de cada actor y los accesos rechazados, mediante una colección de Newman que sirve igual en local, en el CI y contra la URL pública del Sprint 3.

## Requirements

### Requirement: Colección versionada
`backend/tests/api/venddy.postman_collection.json` SHALL tener una carpeta por recorrido con el nombre de su escenario. Cada solicitud SHALL comprobar el estado HTTP, el tipo de contenido y sus campos clave. `npm run recorridos:api` MUST ejecutarla con Newman y terminar con error si una comprobación falla.

#### Scenario: Colección sin datos fijos
- **WHEN** se revisa la colección
- **THEN** no contiene direcciones, tokens ni PIN fijos
- **AND** toma la API, el subdominio y los PIN de variables del entorno de Newman

### Requirement: Recorridos de cada actor
La colección SHALL recorrer en Café Alameda la administración, el comensal, la cocina y la caja, en ese orden. Entre carpetas solo pasa los ids que crea. Al terminar, MUST dejar la carta, el stock y el turno de caja como los encontró.

#### Scenario: Administración prepara el recorrido por la API
- **GIVEN** la API con la semilla
- **WHEN** Ana crea una mesa y un producto, marca el producto agotado y repite un ajuste de stock con la misma clave
- **THEN** la carta muestra el producto no disponible
- **AND** el ajuste repetido responde 200 con el mismo movimiento

#### Scenario: Comensal pide por la API
- **GIVEN** la mesa creada por Ana
- **WHEN** el comensal consulta la carta, valida la mesa y confirma un pedido
- **THEN** el pedido responde 201 y su reintento con la misma clave responde 200 con el mismo id
- **AND** el seguimiento responde 200 en estado `recibido`

#### Scenario: Cocina prepara por la API
- **GIVEN** el pedido del comensal
- **WHEN** María marca sus comandas listas y registra la entrega
- **THEN** el seguimiento del comensal muestra el pedido `entregado`

#### Scenario: Caja cobra por la API
- **GIVEN** el pedido entregado y un turno abierto
- **WHEN** Luis cobra la mesa en efectivo con su clave de idempotencia
- **THEN** la API responde 201 con la nota de venta
- **AND** la cuenta de la mesa queda en cero

### Requirement: Accesos rechazados
La colección SHALL comprobar que la API responde con Problem Details y su `idSolicitud` cuando rechaza:
- una solicitud sin sesión (401);
- un rol sin permiso (403 `permiso-denegado`);
- un id de otro negocio (404);
- un cuerpo inválido (400 `solicitud-invalida`);
- una sesión cerrada (401).

#### Scenario: Accesos rechazados por la API
- **GIVEN** las sesiones de Ana y Luis en Café Alameda
- **WHEN** se envían la solicitud sin sesión, el catálogo con la sesión de Luis, el producto de Dulce Portal, un pedido sin líneas y la sesión ya cerrada
- **THEN** la API responde 401, 403, 404, 400 y 401 con Problem Details y `idSolicitud`
