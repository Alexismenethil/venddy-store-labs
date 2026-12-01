# cocina-web Specification

## Purpose

Dar a cada estación una pantalla de cocina en la web, con la calidad visual de la carta, que no pierde comandas aunque falle el canal.

## Requirements

### Requirement: Cola de la cocina en la web
La vista Cocina SHALL mostrar las comandas pendientes de sus estaciones en una sola cola, de la más antigua a la más nueva, con número, mesa, espera y líneas, y un botón «Listo». Marcar una comanda MUST pasarla al despacho y ofrecer «Deshacer» durante 8 s. El despacho MUST mostrar «Entregar» cuando el pedido está listo, o la estación que falta.

#### Scenario: Comanda nueva en la cocina
- **GIVEN** María en la vista Cocina de Café Alameda
- **WHEN** un comensal envía desde una mesa del negocio un pedido con un Capuchino
- **THEN** la comanda aparece en la cola con el nombre de la mesa, sin recargar la página

#### Scenario: Listo con deshacer
- **GIVEN** una comanda en la cola
- **WHEN** María toca «Listo» y después «Deshacer»
- **THEN** la comanda pasa al despacho y vuelve a la cola, y la web envía los dos cambios en ese orden

#### Scenario: Entrega desde el despacho
- **GIVEN** un pedido listo en el despacho
- **WHEN** María toca «Entregar»
- **THEN** la web registra la entrega y el despacho muestra el pedido como entregado

### Requirement: Relectura de respaldo
La vista Cocina SHALL releer el tablero al conectarse el canal, al reconectarse, al volver a estar visible y cada 25 s mientras está visible, y MUST mostrar si el canal está en vivo o reconectando. Después de cada lectura MUST informar a la API las comandas que mostró por primera vez.

#### Scenario: Comanda perdida visible en 30 s
- **GIVEN** María en la vista Cocina de Café Alameda con el canal en tiempo real bloqueado
- **WHEN** un comensal envía un pedido
- **THEN** la comanda aparece en 30 s o menos sin recargar la página

#### Scenario: Relectura al reconectar
- **GIVEN** la vista Cocina con el canal caído
- **WHEN** el canal se reconecta
- **THEN** la web relee el tablero y muestra «En vivo»

### Requirement: Señales de la cocina
La vista Cocina SHALL sonar al llegar una comanda nueva y una sola vez cuando una comanda pasa 12 minutos en cola, solo con el sonido activado. MUST resaltar la espera desde los 6 minutos, según la hora del servidor, y pedir al navegador que mantenga la pantalla encendida cuando lo permite.

#### Scenario: Sonido al llegar una comanda
- **GIVEN** la vista Cocina con el sonido activado
- **WHEN** llega `comanda:nueva`
- **THEN** la web toca el aviso una vez

#### Scenario: Demora resaltada en la comanda
- **GIVEN** una comanda con 7 minutos en cola según la hora del servidor
- **WHEN** se muestra la cola
- **THEN** su espera aparece resaltada como demora

### Requirement: Estaciones en la web
La sección Estaciones del administrador SHALL listar las estaciones con sus secciones y su personal de preparación, crear una, mover una sección con un selector, asignar personal, desactivar una estación y mostrar el problema que devuelva la API.

#### Scenario: Sección asignada desde la web
- **GIVEN** Ana en la sección Estaciones
- **WHEN** cambia Bebidas a Cocina
- **THEN** la web envía la asignación y muestra Bebidas en Cocina

### Requirement: Pedido anulado en la cocina
Cuando una comanda de la cola o del despacho queda anulada, la vista Cocina SHALL quitarla y mostrar durante 12 s el aviso «Pedido N.º 12 anulado. No lo prepares.», que MUST cerrarse solo, sin pedir ningún toque.

#### Scenario: Aviso de anulación en la cocina
- **GIVEN** la vista Cocina con la comanda del pedido 12 en la cola
- **WHEN** llega `comanda:actualizada` con el estado `anulada` y la web relee el tablero
- **THEN** la comanda sale de la cola y aparece «Pedido N.º 12 anulado. No lo prepares.»

### Requirement: Quién pide en la comanda
La comanda de la vista Cocina SHALL mostrar el nombre del cliente junto a la mesa y una marca «Para llevar» cuando corresponde.

#### Scenario: Comanda con el nombre del cliente
- **GIVEN** una comanda de la Mesa 4 a nombre de «Valeria» para llevar
- **WHEN** aparece en la cola
- **THEN** la comanda muestra «Valeria», la mesa y «Para llevar»
