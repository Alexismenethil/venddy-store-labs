# Tasks

## 1. Esquema y contrato

- [x] 1.1 Crear el cambio de esquema `clientes_y_consumo` con `clientes`, `sesiones_de_cliente`, las columnas de `pedidos` y el índice por cliente. Verificar que se aplica y que «Tablas de negocio con RLS forzado» sigue en verde.
- [x] 1.2 Agregar a `openapi.yaml` las operaciones de clientes, el pedido ampliado y los problemas `credencial-no-valida` y `cuentas-no-disponibles`, y regenerar los tipos del frontend. Verificar con las pruebas de contrato.

## 2. Pedido con nombre y consumo

- [x] 2.1 Escribir primero los escenarios nuevos de `pedido-por-qr`, `comandas-por-estacion` y `cobro-de-cuentas`. Sumar nombre, consumo y cuenta al registro, al seguimiento, al tablero y a las cuentas. Verificar con las pruebas de integración.

## 3. Módulo fidelidad

- [x] 3.1 Crear el dominio, los casos de uso, `VerificadorDeGoogle`, `VerificadorLocal`, los repositorios y las rutas. Verificar con pruebas unitarias del verificador con llaves RSA generadas en la prueba.
- [x] 3.2 Escribir primero los escenarios de `cuentas-de-cliente` y `clientes-del-negocio`, crear el contrato `PedidosDeClientes` y conectar el módulo en `app.ts` con `consultar-clientes`. Verificar con las pruebas de integración y la revisión de arquitectura.

## 4. Web

- [x] 4.1 Escribir primero los escenarios de `cuenta-web` y `pedido-web`. Crear la cuenta en la carta y el último paso del pedido. Verificar con `npm test` y en el navegador a 390 y 1280 px.
- [x] 4.2 Escribir primero los escenarios de `cocina-web`, `caja-web` y `clientes-web`. Mostrar el nombre y el consumo, y crear la sección Clientes. Verificar con `npm test`.
- [x] 4.3 Escribir «Pedido para llevar con nombre» en Playwright. Verificar con `npm run e2e`.

## 5. Cierre

- [x] 5.1 Documentar el módulo `fidelidad`, sus rutas y `GOOGLE_CLIENT_ID` en `diseño-interno-de-modulos.md` y el README. Verificar que la tabla de rutas coincide con `openapi.yaml`.
- [x] 5.2 Ejecutar `openspec validate --all --strict` y `npm run verificar` en backend y frontend. Verificar que todo queda en verde.
