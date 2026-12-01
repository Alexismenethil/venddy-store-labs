# Proposal

## Why

Hoy el pedido sale a cocina con el nombre de la mesa y nada más. La cocina no sabe a quién llamar, la caja no distingue a dos personas de una misma mesa y nadie puede decir «para llevar». El comensal tampoco tiene cuenta: no puede ver lo que pidió en otra visita y el administrador no sabe quiénes vuelven. Este avance cubre:
- **RF-03 / HU03 y RF-13 / HU13:** el pedido lleva el nombre de quien pide y cómo lo toma (en la mesa o para llevar), y el comensal sigue sus pedidos.
- **RF-12 / HU12, primera parte:** identificación opcional con Google Identity (actor «Cliente de fidelidad» de `01-actores.md`) y la lista de clientes del negocio. Las cuentas y sus pedidos no se mezclan entre negocios.
- **AC01 / EQ01:** cada negocio ve solo a sus clientes (RLS forzado).
- **ADR-001 y ADR-002:** se crea el módulo `fidelidad` que el Sprint 1 ya preveía (`estilo-arquitectonico.md`), con Google Identity detrás de un contrato y un adaptador local para el Sprint 2.

## What Changes

- **Pedido:**
  - el cuerpo exige `cliente.nombre` (2 a 40 caracteres) y `consumo` (`mesa` o `llevar`);
  - con la cabecera `Sesion-De-Cliente`, el pedido queda en la cuenta del cliente; una sesión vencida no impide pedir;
  - el seguimiento, la comanda y la cuenta de caja muestran el nombre y el consumo.
- **Cuentas de cliente (módulo `fidelidad`):**
  - ingreso con la credencial de Google Identity, verificada en el servidor (firma RS256, emisor, audiencia, vigencia y correo verificado);
  - fuera de producción y sin `GOOGLE_CLIENT_ID`, un proveedor local con cuentas de prueba `@*.test`;
  - sesión opaca de 30 días, guardada como resumen SHA-256 y revocable;
  - «Mis pedidos»: los últimos 20 pedidos del cliente en ese negocio, con su clave de seguimiento.
- **Clientes del negocio:** lista para el administrador con pedidos, gasto, última visita, búsqueda y la marca de cliente frecuente (3 pedidos en 30 días). Permiso nuevo `consultar-clientes`.
- **Web del comensal:**
  - «Tu cuenta» en la carta: Google, cuentas de prueba en local, «Mis pedidos» y «Cerrar sesión»;
  - el pedido termina en un último paso con el nombre y «En la mesa» o «Para llevar».
- **Web del personal:** la comanda y la cuenta de caja muestran el nombre y «Para llevar»; el panel suma la sección Clientes.

## Capabilities

### New Capabilities

- `cuentas-de-cliente`: proveedor de acceso, ingreso verificado, sesión, cierre, historial y aislamiento por negocio.
- `clientes-del-negocio`: lista de clientes con indicadores, búsqueda, frecuentes y permiso.
- `cuenta-web`: «Tu cuenta» y «Mis pedidos» en la carta.
- `clientes-web`: sección Clientes del administrador.

### Modified Capabilities

- `pedido-por-qr`: nombre, consumo y cuenta en el pedido.
- `pedido-web`: último paso antes de enviar.
- `comandas-por-estacion` y `cocina-web`: nombre y consumo en la comanda.
- `cobro-de-cuentas` y `caja-web`: nombre y consumo en la cuenta.

## Impact

- **Backend:**
  - módulo nuevo `fidelidad` con dominio, casos de uso, adaptadores de Google y local, repositorios y rutas;
  - `pedidos`: nombre, consumo y cuenta en el registro, el seguimiento, la comanda y las cuentas; contrato `PedidosDeClientes` para el historial y los indicadores;
  - cambio de esquema `clientes_y_consumo`: tablas `clientes` y `sesiones_de_cliente` con RLS, columnas nuevas en `pedidos` e índice por cliente;
  - `openapi.yaml`: seis operaciones nuevas y el pedido ampliado;
  - configuración `GOOGLE_CLIENT_ID`.
- **Frontend:** `src/componentes/cuenta/`, `src/componentes/clientes/`, el último paso del pedido, la comanda y la cuenta de caja.
- **Pruebas:** Jest de dominio, integración con PostgreSQL y la web; Playwright con el pedido para llevar.
- **Trazabilidad:** RF-03, RF-12, RF-13; HU03, HU12, HU13; AC01, AC02; EQ01, EQ02; ADR-001, ADR-002.
- **Fuera de alcance:**
  - beneficios y sellos de fidelidad (resto de RF-12): necesitan reglas del negocio y canje en caja;
  - ingreso central para subdominios que no estén registrados como orígenes en Google: va con el despliegue del Sprint 3;
  - borrar la cuenta y exportar los datos del cliente.
