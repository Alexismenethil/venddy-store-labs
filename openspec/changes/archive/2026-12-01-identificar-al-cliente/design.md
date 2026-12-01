# Design

## Context

El pedido nace en `pedidos` con el token de la mesa (ADR-004) y la cocina y la caja lo leen por mesa. El Sprint 1 prevé un módulo `fidelidad` con Google Identity como servicio externo (C4 nivel 3: «Fidelidad → Google Identity: identificar al cliente»). El Sprint 2 corre en local, con un adaptador local por cada servicio externo.

## Goals / Non-Goals

**Goals:** nombre y consumo en cada pedido; cuenta opcional con Google por negocio; historial del cliente; lista de clientes para el administrador.

**Non-Goals:** sellos, descuentos y canje (resto de RF-12); delivery; borrar la cuenta.

## Decisions

### 1. Datos

Cambio de esquema `clientes_y_consumo`:

| Tabla | Cambio |
|---|---|
| `clientes` | `id`, `negocio_id`, `proveedor` (`google`, `local`), `sujeto`, `correo`, `nombre`, `foto`, `registrado_en`, `ultimo_ingreso_en`. Únicos `(negocio_id, id)` y `(negocio_id, proveedor, sujeto)`. |
| `sesiones_de_cliente` | Igual que `sesiones_de_personal`: resumen SHA-256 único, `vence_en` a 30 días y `revocada_en`. |
| `pedidos` | `cliente_nombre VARCHAR(40) NOT NULL DEFAULT ''`, `consumo` (`mesa`, `llevar`) con `mesa` por defecto y `cliente_id` opcional con llave foránea compuesta hacia `clientes`. |

Las dos tablas nuevas pasan por `aislar_por_negocio` (RLS forzado). El índice parcial `pedidos (negocio_id, cliente_id, recibido_en DESC) WHERE cliente_id IS NOT NULL` sirve al historial y a los indicadores. Los pedidos anteriores quedan con nombre vacío y consumo `mesa`.

**Alternativa descartada:** una sola cuenta global por persona. RF-12 exige no mezclar cuentas entre negocios, y una cuenta por negocio deja que RLS la aísle sin excepciones.

### 2. Módulo `fidelidad`

| Capa | Pieza |
|---|---|
| dominio | `Identidad`, validación del nombre y la regla de cliente frecuente (3 pedidos en 30 días). |
| aplicación | `CuentasDeClientes` (acceso, ingresar, consultar, cerrar, historial e identificar) y `ClientesDelNegocio`. Puertos: `VerificadorDeIdentidad`, `RepositorioDeClientes`, `RepositorioDeSesionesDeCliente`. |
| infraestructura | `VerificadorDeGoogle`, `VerificadorLocal` y los repositorios Prisma. |
| presentación | `clientes.rutas.ts`. |

`fidelidad` lee el historial y los indicadores por el contrato `PedidosDeClientes` que exporta `pedidos`. `pedidos` identifica al cliente con su propio puerto `IdentificacionDeClientes`, que `app.ts` conecta con `fidelidad`. Así no hay importaciones en ciclo entre módulos.

### 3. Verificación de Google sin dependencias

`VerificadorDeGoogle` descarga las llaves de `https://www.googleapis.com/oauth2/v3/certs`, las guarda según su `Cache-Control` y verifica la firma RS256 con `node:crypto`. Comprueba:
- el emisor, `accounts.google.com` con o sin `https://`;
- la audiencia, igual a `GOOGLE_CLIENT_ID`;
- la vigencia, con 60 s de margen;
- `email_verified`.

La web usa Google Identity Services con su botón oficial y la respuesta por `callback`: no hay secreto OAuth ni redirección.

**Alternativa descartada:** `jose` o `google-auth-library`. Suman dependencias para lo que `node:crypto` ya resuelve, y `jose` solo se publica como ESM.

### 4. Proveedor local

Sin `GOOGLE_CLIENT_ID` y fuera de producción, `VerificadorLocal` acepta `local.<base64url de {correo, nombre}>` con correos `@*.test`. El sujeto es `local:<correo>`. En producción sin Google, el acceso responde `proveedor: null` y el ingreso, 503.

### 5. Pedido

- El cuerpo suma `cliente: { nombre }` y `consumo`. El nombre se recorta y se valida en el dominio del pedido.
- La sesión del cliente viaja en `Sesion-De-Cliente`, porque `Authorization` ya lleva el token de la mesa.
- La sesión se resuelve antes de la transacción del pedido. Si no es válida, el pedido sigue sin cuenta: el comensal ya está en la mesa y perder el pedido por una sesión vencida es peor que perder el vínculo.
- La huella de idempotencia suma el nombre, el consumo y el cliente.

### 6. Web

- `src/componentes/cuenta/`: proveedor de la cuenta, hoja «Tu cuenta», botón de Google y cuentas de prueba. La sesión se guarda en `localStorage` por subdominio.
- El último paso del pedido sigue la guía visual de la carta: rótulo «Último paso», nombre con su línea fina, consumo en dos baldosas y el total en el pie fijo. El nombre del invitado se recuerda en el dispositivo.
- La comanda muestra el nombre en la tipografía display junto a la mesa, con una cinta «Para llevar».
- Clientes en el panel: tres cifras, podio de los tres que más vuelven y lista con búsqueda.

## Risks / Trade-offs

- **Orígenes de Google:** Google Identity no acepta comodines. Cada subdominio debe registrarse como origen hasta que el Sprint 3 agregue un ingreso central. Queda en el README.
- **Llaves de Google:** si la descarga falla, el ingreso responde 401 y el pedido sigue funcionando como invitado.
- **Datos personales:** el correo solo lo ve el administrador con `consultar-clientes`, y la bitácora no lo registra.
