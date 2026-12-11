# plataforma-web Specification

## Purpose

Dar al operador, en `venddy.store/plataforma`, una vista clara para entrar con su cuenta, ver qué negocios están al día y crear, suspender o reactivar uno en pocos toques.

## Requirements

### Requirement: Ingreso a la plataforma en la web
`/plataforma` SHALL mostrar el botón oficial de Google con el proveedor `google`, la cuenta de prueba de la operadora con `local` y un aviso sin ingreso con `null`. La sesión MUST guardarse solo en la pestaña; si la API la rechaza, la web MUST olvidarla y volver al ingreso. Un 403 MUST explicarse sin entrar. La página MUST llevar `noindex`.

#### Scenario: Ingreso a la plataforma con la cuenta de prueba
- **GIVEN** la API con el proveedor `local`
- **WHEN** se abre `localhost:3000/plataforma`, se elige «Entrar como Lucía Paredes» y se recarga la página
- **THEN** se ve la lista de negocios, la sesión sigue después de recargar y la página lleva `noindex`

#### Scenario: Cuenta sin acceso a la plataforma
- **GIVEN** el proveedor `google` y una credencial que la API rechaza con 403 y `operador-no-autorizado`
- **WHEN** Google entrega esa credencial a la web
- **THEN** la web dice «Tu cuenta no tiene acceso a la plataforma» y sigue en el ingreso

#### Scenario: Sesión de plataforma vencida
- **GIVEN** una sesión guardada en la pestaña que la API responde con 401
- **WHEN** se abre `/plataforma`
- **THEN** la web olvida esa sesión y muestra el ingreso

#### Scenario: Plataforma sin acceso disponible
- **GIVEN** la API responde el acceso con `proveedor: null`
- **WHEN** se abre `/plataforma`
- **THEN** la web dice que el acceso a la plataforma no está disponible y no muestra ningún botón de ingreso

### Requirement: Plataforma solo en el dominio raíz
`/plataforma` SHALL existir solo en el dominio raíz. En el subdominio de un negocio MUST responder 404.

#### Scenario: Plataforma fuera del dominio raíz
- **GIVEN** el negocio `dulce-portal` registrado
- **WHEN** se abre `http://dulce-portal.localhost:3000/plataforma`
- **THEN** la web responde 404

### Requirement: Negocios en la plataforma web
La vista SHALL mostrar las cifras de activos, por cobrar y suspendidos, una búsqueda por nombre o subdominio y una fila por negocio con su nombre, su subdominio, su tipo, su estado y la vigencia en texto, como «Al día hasta el 20 dic», «Vence en 3 días» o «Venció hace 6 días».

#### Scenario: Negocios en la plataforma
- **GIVEN** Dulce Portal al día, Café Alameda con el pago vencido hace 6 días y Cerrado Temporal suspendido
- **WHEN** Lucía abre la plataforma
- **THEN** ve dos activos, uno por cobrar y uno suspendido, y la fila de Café Alameda dice «Venció hace 6 días»

#### Scenario: Buscar un negocio en la plataforma
- **GIVEN** esos tres negocios en pantalla
- **WHEN** Lucía escribe «ALAM» en la búsqueda
- **THEN** solo queda Café Alameda

### Requirement: Alta de negocio en la web
«Nuevo negocio» SHALL abrir una hoja con nombre, subdominio, tipo y administrador. El subdominio MUST sugerirse desde el nombre hasta que el operador lo edite, y el PIN MUST llegar sugerido con seis dígitos válidos. Al crear, la hoja MUST mostrar la dirección del panel, el administrador y su PIN con «Copiar datos». Un 409 o un 422 MUST explicarse junto a su campo sin cerrar la hoja.

#### Scenario: Subdominio sugerido desde el nombre
- **GIVEN** la hoja «Nuevo negocio» abierta
- **WHEN** Lucía escribe «Café Ñandú & Té» como nombre
- **THEN** el subdominio sugerido es `cafe-nandu-te`, y después de editarlo a mano ya no cambia con el nombre

#### Scenario: Alta de un negocio en la web
- **GIVEN** la hoja «Nuevo negocio» abierta
- **WHEN** Lucía escribe «La Esquina», elige Restaurante, escribe Rosa como administradora y toca «Crear negocio»
- **THEN** la web envía el alta con `la-esquina` y el PIN sugerido, que no es simple, y muestra la dirección del panel de `la-esquina`, a Rosa y su PIN con «Copiar datos»

#### Scenario: Subdominio ocupado en la web
- **GIVEN** la hoja con los datos de un negocio y la API que responde 409 con `subdominio-ocupado`
- **WHEN** Lucía toca «Crear negocio»
- **THEN** la hoja sigue abierta y el campo del subdominio dice que ese subdominio ya está en uso

#### Scenario: Del alta al primer ingreso del administrador
- **GIVEN** la plataforma local con la cuenta de prueba de Lucía
- **WHEN** Lucía crea un negocio y su administradora entra en `<subdominio>.localhost:3000/personal` con el PIN que mostró la hoja
- **THEN** la administradora ve el panel de su negocio

### Requirement: Acciones sobre un negocio en la web
Cada fila SHALL ofrecer «Registrar mes pagado», que guarda un mes después de la fecha mayor entre `pagadoHasta` y hoy, y «Suspender» o «Reactivar». «Suspender» MUST pedir confirmación y avisar que la carta y el panel dejarán de estar disponibles y que el personal perderá su sesión.

#### Scenario: Mes pagado desde la plataforma
- **GIVEN** Café Alameda pagado hasta el 05/12/2026 y hoy 11/12/2026
- **WHEN** Lucía toca «Registrar mes pagado»
- **THEN** la web envía `pagadoHasta: "2027-01-11"` y la fila dice «Al día hasta el 11 ene»
- **AND** desde un pago hasta el 31/01/2027 el mes siguiente es el 28/02/2027

#### Scenario: Suspensión confirmada en la plataforma
- **GIVEN** La Esquina activa en la lista
- **WHEN** Lucía toca «Suspender» y confirma el aviso
- **THEN** la web envía `estado: "suspendido"` solo después de confirmar, y la fila muestra «Suspendido» y «Reactivar»

### Requirement: Alta del operador con IA
Si la IA está disponible, «Nuevo negocio» SHALL ofrecer «Llenar con IA» con el cupo del operador. La propuesta completa nombre, subdominio y tipo, y muestra un resumen de la carta que el operador puede quitar; el alta envía esa carta. La lista de negocios MUST mostrar el correo del dueño en las altas propias.

#### Scenario: Alta del operador con IA
- **WHEN** el operador describe una cafetería y toca «Proponer»
- **THEN** el formulario queda con «Café Aurora», `cafe-aurora` y Cafetería, muestra «Cafés · 2 productos» y el alta envía la carta

#### Scenario: Negocio creado por su dueño
- **WHEN** la lista incluye un negocio creado desde `/crear`
- **THEN** muestra «Se registró solo» con el correo del dueño
