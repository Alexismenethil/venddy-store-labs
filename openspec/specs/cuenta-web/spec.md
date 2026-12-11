# cuenta-web Specification

## Purpose

Dar al comensal una cuenta opcional en la carta para que su nombre y sus pedidos lo acompañen de una visita a otra.

## Requirements

### Requirement: Tu cuenta en la carta
La carta SHALL ofrecer «Tu cuenta» en su cabecera. Con el proveedor `google`, la hoja MUST ofrecer «Continuar con Google», que abre el botón oficial de Google Identity en el dominio raíz y devuelve la credencial a la carta; con `local`, MUST ofrecer cuentas de prueba ficticias. Al ingresar, la sesión MUST conservarse al recargar; si la API la rechaza, la web MUST olvidarla y volver a ofrecer el ingreso.

#### Scenario: Ingreso con una cuenta de prueba
- **GIVEN** la carta de `dulce-portal` con el proveedor `local`
- **WHEN** el comensal abre «Tu cuenta», elige a Valeria Ríos y recarga
- **THEN** la hoja muestra su nombre y su correo, y sigue dentro después de recargar

#### Scenario: Botón de Google en la carta
- **GIVEN** la carta con el proveedor `google`
- **WHEN** el comensal abre «Tu cuenta», toca «Continuar con Google» y la ventana del dominio raíz devuelve una credencial
- **THEN** la web envía esa credencial a la API y descarta los mensajes de otro origen o estado

#### Scenario: Cuenta vencida en la carta
- **GIVEN** una sesión guardada que la API ya no reconoce
- **WHEN** se abre la carta
- **THEN** la web olvida la sesión y «Tu cuenta» vuelve a ofrecer el ingreso

### Requirement: Mis pedidos en la cuenta
Con sesión, la hoja SHALL listar los pedidos del cliente con número, fecha, estado, consumo y total, y «Cerrar sesión» MUST revocarla en la API.

#### Scenario: Mis pedidos en la cuenta
- **GIVEN** Valeria con un pedido en preparación y otro entregado
- **WHEN** abre «Tu cuenta»
- **THEN** ve los dos pedidos con su estado y su total, el más reciente primero

#### Scenario: Cierre de sesión del cliente
- **GIVEN** Valeria con la hoja abierta
- **WHEN** toca «Cerrar sesión»
- **THEN** la web revoca la sesión en la API y vuelve a ofrecer el ingreso
