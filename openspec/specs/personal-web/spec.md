# personal-web Specification

## Purpose

Dar al personal un ingreso con PIN y un panel en la web de su negocio, con el mismo cuidado visual que la carta.

## Requirements

### Requirement: Ingreso del personal en la web
`/personal` en el subdominio del negocio SHALL mostrar un selector «¿Quién entra?» con el personal activo y un teclado de PIN, y entrar al marcar el sexto dígito. El selector MUST filtrar por nombre al escribir, recorrerse con el teclado y recordar en el dispositivo a la última persona que entró. La sesión MUST conservarse al recargar la pestaña y terminar con «Cerrar sesión». Si la API rechaza la sesión, la web MUST volver al ingreso.

#### Scenario: Ingreso desde la web
- **GIVEN** Ana en `http://dulce-portal.localhost:3000/personal`
- **WHEN** la elige en el selector, marca su PIN y recarga la pestaña
- **THEN** ve el panel con su nombre y su rol, y sigue dentro después de recargar

#### Scenario: PIN incorrecto en la web
- **GIVEN** el ingreso con Luis elegido
- **WHEN** marca un PIN que la API rechaza
- **THEN** el teclado se vacía y la web dice «PIN incorrecto»

#### Scenario: Sesión perdida vuelve al ingreso
- **GIVEN** el panel abierto con una sesión que la API ya revocó
- **WHEN** la web consulta la API y recibe 401
- **THEN** muestra el ingreso y borra la sesión guardada

#### Scenario: Selector del personal con búsqueda
- **GIVEN** doce personas activas en el negocio
- **WHEN** se abre el selector, se escribe «ma» y se elige con las flechas y Enter
- **THEN** la lista muestra solo los nombres con «ma» y queda elegida la persona marcada

#### Scenario: Última persona recordada
- **GIVEN** Luis entró antes en ese dispositivo
- **WHEN** se vuelve a abrir `/personal`
- **THEN** Luis ya está elegido y solo falta su PIN

### Requirement: Panel según el rol
El panel SHALL mostrar solo las secciones permitidas por el rol:
- el administrador ve Inicio, Cocina, Caja, Carta, Stock, Clientes, Reportes, Mesas, Personal y Estaciones, y entra a Inicio;
- caja ve Caja y Cocina, y entra a Caja;
- preparación entra directo a Cocina.

Ningún rol MUST ver una sección que su permiso no cubre.

#### Scenario: Panel según el rol
- **GIVEN** Luis con rol `caja` y Ana con rol `administrador`
- **WHEN** cada uno entra al panel
- **THEN** Ana entra a Inicio y ve sus diez secciones, y Luis entra a Caja y ve solo Caja y Cocina

#### Scenario: Preparación entra a la cocina
- **GIVEN** María con rol `preparacion`
- **WHEN** entra al panel
- **THEN** ve la vista Cocina con las comandas de sus estaciones

#### Scenario: Caja también ve la cocina
- **GIVEN** Luis en su panel de caja
- **WHEN** toca Cocina
- **THEN** ve las comandas de todas las estaciones y puede marcarlas listas

### Requirement: Mesas en la web
La sección Mesas SHALL listar las mesas, crear una y regenerar su código QR después de confirmar que el anterior dejará de servir. El QR MUST apuntar a `<origen>/#mesa=<token>`, mostrar el nombre de la mesa e imprimirse sin el resto del panel.

#### Scenario: Mesa nueva lista para pedir
- **GIVEN** Ana en la sección Mesas
- **WHEN** crea «Terraza 2» y abre el enlace de su código QR
- **THEN** la carta muestra «Terraza 2» como la mesa del pedido

#### Scenario: QR regenerado con confirmación
- **GIVEN** la «Mesa 4» en la sección Mesas
- **WHEN** Ana pide un QR nuevo y confirma el aviso
- **THEN** la web muestra el QR nuevo, y sin confirmar no llama a la API

### Requirement: Personal en la web
La sección Personal SHALL listar al personal, dar de alta con nombre, rol y un PIN confirmado dos veces, cambiar el rol, desactivar, restablecer el PIN y cerrar sus sesiones, y mostrar el problema que devuelva la API.

#### Scenario: Alta de personal en la web
- **GIVEN** Ana en la sección Personal
- **WHEN** da de alta a «Pedro» con un PIN que no coincide al confirmarlo, y después con el mismo PIN
- **THEN** la web avisa que los PIN no coinciden sin llamar a la API, y después muestra a Pedro en la lista

### Requirement: Navegación del panel
En el escritorio, el panel del administrador SHALL mostrar un menú lateral con las secciones agrupadas y la actual marcada con `aria-current="page"`. En el teléfono MUST mostrar una barra inferior con Inicio, Carta, Reportes y «Más», que abre las demás secciones. La sección elegida MUST quedar en la dirección y conservarse al recargar.

#### Scenario: Menú lateral del administrador
- **GIVEN** Ana en el panel en una pantalla de 1280 px
- **WHEN** elige Clientes en el menú lateral
- **THEN** ve Clientes, la opción queda marcada como actual y la dirección dice `?seccion=clientes`

#### Scenario: Barra inferior en el teléfono
- **GIVEN** Ana en el panel en una pantalla de 390 px
- **WHEN** toca «Más» y elige Mesas
- **THEN** la hoja muestra las secciones que no caben en la barra y la web abre Mesas

#### Scenario: Sección conservada al recargar
- **GIVEN** Ana en `?seccion=stock`
- **WHEN** recarga la pestaña
- **THEN** sigue en Stock

### Requirement: Inicio del administrador
Inicio SHALL mostrar indicadores con ícono (ventas, pedidos y ticket de hoy con su variación semanal y su curva de 14 días; clientes con cuenta y nuevos), la tendencia de 14 días, las horas pico, los medios con logo, lo más pedido con foto, los pedidos en curso, la caja y el stock bajo, con enlace a su sección. Sin ventas hoy, MUST decirlo y mantener la tendencia.

#### Scenario: Inicio con el día del negocio
- **GIVEN** ventas hoy, dos pedidos en preparación, el turno abierto y la Copa Oreo con 2 unidades
- **WHEN** Ana entra al panel
- **THEN** Inicio muestra las ventas con su variación, la tendencia, los dos pedidos, el turno abierto y la Copa Oreo con stock bajo

#### Scenario: Inicio sin ventas todavía
- **GIVEN** un negocio sin ventas hoy y con ventas la semana anterior
- **WHEN** Ana entra al panel
- **THEN** Inicio dice que todavía no hay ventas hoy y muestra la tendencia de 14 días

#### Scenario: Inicio con indicadores y gráficos
- **GIVEN** ventas en los últimos 14 días con Yape y efectivo, y un Capuchino con foto como el más vendido
- **WHEN** Ana entra al panel
- **THEN** Inicio muestra los cuatro indicadores, el ticket con su variación, las horas pico, los medios con su logo y el Capuchino con su foto
