# Proposal

## Why

Desde el avance 4 un pedido confirmado solo deja una línea en la bitácora: nadie en el negocio lo ve, y el comensal lo sigue en `recibido` para siempre. Este avance lleva el pedido a quien lo prepara:
- **RF-06 / HU06:** distribuir comandas por estación y actualizar sus estados. Solo las estaciones autorizadas del negocio reciben el pedido.
- **AC07 / EQ12:** un aviso perdido se recupera en 30 s o menos. La meta es «comanda visible en ≤ 30 s» con el canal bloqueado.
- **ADR-006, DA03 y RC03:** Socket.IO comunica los cambios después de confirmar; REST es la fuente del estado y la reconexión lo relee.
- **RC04 y ADR-005:** conexión autorizada con la sesión del avance 5, y salas por negocio y estación.
- **RF-13:** el comensal ya relee su pedido cada 25 s; con este avance su estado avanza de verdad.

## What Changes

- **Estaciones del negocio:** por ejemplo, Cocina y Barra. Cada sección de la carta se prepara en una estación, y una sección sin asignar va a la estación principal, la primera activa.
  - El administrador crea estaciones, les asigna secciones y personal de preparación, y las desactiva si no están en uso.
- **Comandas por estación:** al confirmar un pedido se crea, en la misma transacción, una comanda por cada estación que interviene, con sus líneas. Un reintento idempotente no repite comandas.
- **Tablero de la cocina por REST:**
  - cada persona ve solo las comandas de sus estaciones; el administrador ve todas;
  - la pantalla confirma qué comandas mostró, y esa marca pasa el pedido a `en_preparacion`;
  - un solo gesto por comanda, «Listo», que se puede deshacer;
  - el pedido queda `listo` cuando todas sus comandas lo están, y `entregado` cuando alguien lo entrega desde el despacho.
- **Avisos en tiempo real con Socket.IO:**
  - la conexión exige una sesión vigente con el permiso `cambiar-preparacion`, y une la pantalla a las salas de sus estaciones;
  - los avisos solo llevan identificadores; la pantalla relee el tablero por REST;
  - cada 30 s el servidor vuelve a comprobar la sesión y las estaciones de cada conexión;
  - un aviso que falla no deshace nada.
- **Relectura de respaldo:** la pantalla relee al conectar, al reconectar, al volver a estar visible y cada 25 s. Con el canal bloqueado, la comanda aparece en 30 s o menos.
- **Web de la cocina**, según la guía visual:
  - comandas como papel de impresora térmica en una sola cola, con un botón «Listo»;
  - despacho al costado, aviso para deshacer, sonido al llegar un pedido y al pasar de 12 minutos;
  - estado del canal y pantalla siempre encendida.
- **Estaciones en la web:** el administrador asigna secciones y personal desde el panel.

## Capabilities

### New Capabilities

- `estaciones-de-cocina`: estaciones del negocio con sus secciones y su personal de preparación.
- `comandas-por-estacion`: reparto del pedido confirmado en comandas, una por estación, dentro de su transacción.
- `preparacion-del-pedido`: tablero REST de la cocina, comandas vistas y listas, entrega y estado del pedido que ve el comensal.
- `avisos-en-tiempo-real`: conexión Socket.IO autorizada, salas por estación y avisos después de confirmar.
- `cocina-web`: pantalla de la cocina con relectura de respaldo, y estaciones en el panel del administrador.

### Modified Capabilities

- `personal-web`: el panel por rol suma Cocina y Estaciones; preparación entra directo a la cocina.

## Impact

- **Backend:**
  - `modulos/pedidos` suma estaciones, comandas, el tablero y los avisos. Es el módulo «Pedidos y cocina» de la arquitectura;
  - `catalogo` agrega a su oferta la sección y la foto de cada producto, y un contrato para listar sus secciones;
  - `compartido/infraestructura` suma el servidor Socket.IO, que se cierra con el apagado ordenado;
  - esquema: cambio `cocina_por_estaciones` con 4 tablas nuevas con RLS forzado, la estación y la foto en cada línea, y la estación «Cocina» con sus comandas para los datos existentes;
  - `openapi.yaml`: 7 rutas y 6 problemas nuevos. Los avisos de Socket.IO se documentan en el diseño interno;
  - dependencia `socket.io` 4.8.4.
- **Frontend:** `src/componentes/cocina/`, la sección Estaciones del panel y el paquete `socket.io-client` 4.8.4, que solo carga la web del personal.
- **Pruebas:**
  - Jest con el estado del pedido según sus comandas;
  - integración con PostgreSQL para el reparto, la concurrencia entre estaciones y la autorización de conexiones;
  - Playwright para la comanda nueva y para EQ12 con el canal bloqueado.
- **Documentación:**
  - comandas, rutas y avisos en `docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md`;
  - resultado de EQ12 en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- **Trazabilidad:** RF-06, RF-13; HU06; AC07; EQ01, EQ02, EQ12; DA03; RC03, RC04, RC05; ADR-005 y ADR-006.
- **Fuera de alcance:**
  - anular un pedido y retirarlo del tablero (RF-14, avance 7);
  - editar secciones y productos (avance 8, que usa la regla de la estación principal);
  - tiempos por estación y reportes (RF-10, iteración 2);
  - avisos en tiempo real para el comensal, que conserva la relectura de 25 s;
  - más de una instancia de la API, que necesitaría el adaptador de PostgreSQL de Socket.IO (RC05).
