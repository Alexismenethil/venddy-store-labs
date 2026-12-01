# personal-web Specification

## Purpose

Dar al personal un ingreso con PIN y un panel en la web de su negocio, con el mismo cuidado visual que la carta.

## Requirements

### Requirement: Ingreso del personal en la web
`/personal` en el subdominio del negocio SHALL mostrar el personal activo y un teclado de PIN, y entrar al marcar el sexto dígito. La sesión MUST conservarse al recargar la pestaña y terminar con «Cerrar sesión». Si la API rechaza la sesión, la web MUST volver al ingreso.

#### Scenario: Ingreso desde la web
- **GIVEN** Ana en `http://dulce-portal.localhost:3000/personal`
- **WHEN** elige su nombre, marca su PIN y recarga la pestaña
- **THEN** ve el panel con su nombre y su rol, y sigue dentro después de recargar

#### Scenario: PIN incorrecto en la web
- **GIVEN** el ingreso con Luis elegido
- **WHEN** marca un PIN que la API rechaza
- **THEN** el teclado se vacía y la web dice «PIN incorrecto»

#### Scenario: Sesión perdida vuelve al ingreso
- **GIVEN** el panel abierto con una sesión que la API ya revocó
- **WHEN** la web consulta la API y recibe 401
- **THEN** muestra el ingreso y borra la sesión guardada

### Requirement: Panel según el rol
El panel SHALL mostrar solo las secciones permitidas por el rol: Cocina, Caja, Carta, Stock, Reportes, Mesas, Personal y Estaciones para el administrador; Cocina para preparación y Caja para caja, que entran directo a su vista. Ningún rol MUST ver una sección que su permiso no cubre.

#### Scenario: Panel según el rol
- **GIVEN** Luis con rol `caja` y Ana con rol `administrador`
- **WHEN** cada uno entra al panel
- **THEN** Ana ve Cocina, Caja, Carta, Stock, Reportes, Mesas, Personal y Estaciones, y Luis entra directo a la vista Caja sin ver las demás

#### Scenario: Preparación entra a la cocina
- **GIVEN** María con rol `preparacion`
- **WHEN** entra al panel
- **THEN** ve la vista Cocina con las comandas de sus estaciones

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
