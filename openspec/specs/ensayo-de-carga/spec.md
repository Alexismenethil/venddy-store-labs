# ensayo-de-carga Specification

## Purpose

Medir con k6 cómo responde la API al perfil de carga del Sprint 1 y por encima de él, por escalones hasta 2 000 usuarios virtuales, con los límites de EQ04 y EQ11 y los datos íntegros al terminar.

## Requirements

### Requirement: Datos del ensayo
`npm run ensayo:preparar` SHALL crear por defecto 20 negocios de 15 mesas con carta, estaciones, personal, un turno abierto y 30 días de pedidos entregados y cobrados. También SHALL escribir sus subdominios, tokens de mesa y PIN ficticios en un archivo ignorado por git. Las pruebas MAY pedir menos negocios, mesas o días.

#### Scenario: Datos del ensayo preparados
- **GIVEN** una base de pruebas con el esquema aplicado
- **WHEN** se preparan dos negocios de tres mesas con un día de historial
- **THEN** cada negocio tiene sus tres mesas, su personal, su turno abierto y pedidos cobrados de ese día
- **AND** el archivo de accesos trae sus tokens y PIN

### Requirement: Base del ensayo protegida
La preparación MUST escribir solo en una base local cuyo nombre termina en `_ensayo` o `_pruebas`, y MUST rechazar cualquier otra sin cambiarla.

#### Scenario: Base de desarrollo protegida
- **GIVEN** la base `venddy`
- **WHEN** se intenta preparar el ensayo en ella
- **THEN** el comando termina con error y la base no cambia

### Requirement: Usuarios del perfil de carga
Cada usuario virtual SHALL actuar como comensal o como personal, con pausas entre acciones:
- el comensal mira la carta o sigue su pedido cada 25 s;
- la cocina relee sus comandas cada 25 s y las avanza;
- la caja relee sus cuentas cada 25 s y cobra las mesas entregadas.

Los pedidos SHALL llegar en proporción al escalón, con 8 por minuto en 480 usuarios. Con 480 usuarios, el plan MUST producir entre 24 y 36 solicitudes/s.

#### Scenario: Perfil de carga en el pico
- **GIVEN** el plan de usuarios del ensayo
- **WHEN** se calcula su tasa con 480 usuarios
- **THEN** da entre 24 y 36 solicitudes por segundo
- **AND** la carta y el seguimiento son las operaciones más frecuentes

### Requirement: Escalones hasta 2 000 usuarios virtuales
`backend/tests/carga/escalones.k6.js` SHALL subir por escalones de 120, 240, 480, 960, 1 500 y 2 000 usuarios virtuales. Cada escalón SHALL tener 30 s de subida y 2 min sostenidos. Cada solicitud MUST llevar la etiqueta de su escalón y de su operación, y solo el tramo sostenido cuenta para el escalón.

#### Scenario: Escalones del ensayo
- **WHEN** se revisa el guion de escalones
- **THEN** declara los seis escalones con su subida y su tramo sostenido
- **AND** etiqueta cada solicitud con su escalón y su operación

### Requirement: Límites del pico doble
En el escalón de 960 usuarios, con la API a 0,5 CPU y 512 MB, el ensayo MUST exigir:
- p95 de carta ≤ 500 ms, de confirmación ≤ 1 s y de llegada a cocina ≤ 2 s;
- errores < 1 %;
- memoria máxima < 512 MB.

Un límite incumplido SHALL informarse como «no cumple» sin detener los escalones siguientes.

#### Scenario: Pico doble con los límites de EQ04
- **GIVEN** los resultados del escalón de 960 usuarios con un p95 de carta de 620 ms
- **WHEN** se arma el resumen
- **THEN** el escalón queda «no cumple» por la carta
- **AND** los demás límites se informan con su valor

### Requirement: Punto de quiebre informado
Al terminar, el ensayo SHALL escribir un resumen en JSON y en Markdown. Por escalón, el resumen muestra solicitudes por segundo, p95 por operación, porcentaje de errores, llegada a cocina, CPU y memoria máximas. MUST señalar el primer escalón que incumple un límite de EQ04 o indicar que ninguno lo incumplió.

#### Scenario: Quiebre señalado en el resumen
- **GIVEN** resultados donde los escalones hasta 960 cumplen y el de 1 500 supera el 1 % de errores
- **WHEN** se arma el resumen
- **THEN** señala el escalón de 1 500 usuarios como punto de quiebre

#### Scenario: Ensayo sin quiebre
- **GIVEN** resultados donde todos los escalones cumplen los límites
- **WHEN** se arma el resumen
- **THEN** indica que ningún escalón los incumplió hasta 2 000 usuarios

### Requirement: Comparación de ensayos
El ensayo SHALL repetirse con 1 CPU y 1 GB y con `CARTA_TTL_MS=0` en el mismo entorno. `npm run ensayo:comparar` MUST mostrar, por escalón, la diferencia de p95, errores, CPU y memoria entre dos resúmenes y el punto de quiebre de cada uno.

#### Scenario: Ganancia al duplicar recursos
- **GIVEN** un resumen con 0,5 CPU y 512 MB y otro con 1 CPU y 1 GB
- **WHEN** se comparan
- **THEN** la comparación muestra por escalón la diferencia de p95 y de errores
- **AND** muestra el punto de quiebre de cada uno

#### Scenario: Carta con y sin caché bajo carga
- **GIVEN** un resumen con la caché de 20 s y otro sin caché
- **WHEN** se comparan
- **THEN** la comparación muestra por escalón el p95 de la carta y la CPU de cada uno

### Requirement: Llegada a cocina medida
Durante el ensayo, un medidor conectado por Socket.IO como cocina en cada negocio SHALL registrar cuánto tarda en llegar el aviso de cada comanda nueva desde su creación. El resumen MUST recibir el p95 de cada escalón.

#### Scenario: Llegada a cocina medida
- **GIVEN** el medidor conectado a la cocina de Dulce Portal
- **WHEN** se confirman tres pedidos
- **THEN** registra tres llegadas con su demora
- **AND** calcula su p95

### Requirement: Datos íntegros después del ensayo
`backend/tests/carga/integridad.sql` SHALL comprobar en la base del ensayo que:
- cada pedido tiene a lo sumo una clave, una sola reserva y sus comandas, y cada comanda tiene líneas;
- ninguna existencia es negativa;
- los números de pedido y de nota no se repiten en un negocio;
- cada cobro cuadra con sus pagos y sus pedidos, y los contadores no quedan atrás;
- no quedan claves pendientes.

MUST terminar con error y nombrar la regla incumplida si una falla.

#### Scenario: Integridad después del ensayo
- **GIVEN** pedidos confirmados, cobrados y anulados en la base
- **WHEN** se ejecuta la comprobación de integridad
- **THEN** aprueba

#### Scenario: Pedido sin comanda detectado
- **GIVEN** un pedido cuya comanda se eliminó con el rol propietario
- **WHEN** se ejecuta la comprobación de integridad
- **THEN** termina con error y nombra la regla del pedido sin comanda

### Requirement: Reporte bajo carga
`backend/tests/carga/reportes.k6.js` SHALL pedir el reporte de los últimos 30 días de los negocios de la base de ensayo, a una consulta por segundo durante 2 min, con la API a 0,5 CPU y 512 MB. MUST exigir un p95 de 3 s o menos y menos de 1 % de errores, como pide EQ04.

#### Scenario: Umbrales del ensayo de reportes
- **WHEN** se revisa el guion de reportes
- **THEN** declara el rango de 30 días, una consulta por segundo durante 2 min, un p95 de 3 s o menos y menos de 1 % de errores
