# Tasks

## 1. Esquema, semilla y piezas compartidas

- [ ] 1.1 Crear `administracion.prisma` con el enum `rol_de_personal` y los modelos `Personal` y `SesionDePersonal`. Crear el cambio de esquema `acceso_del_personal` con los `CHECK`, los índices únicos `(negocio_id, lower(nombre))` en `personal` y en `mesas`, `aislar_por_negocio` y los permisos de `venddy_app` sin DELETE. Verificar con «Tablas de negocio con RLS forzado» y aplicando el esquema en una base nueva.
- [ ] 1.2 Sembrar personal de demostración en los dos negocios (administración, caja, preparación y una persona desactivada) con PIN de prueba, y dejar esos PIN en `frontend/e2e/ayuda/personal.ts`. Verificar repitiendo la semilla sin errores.
- [ ] 1.3 Mover `ResumidorSha256` a `compartido/infraestructura` y el puerto `Resumidor` a `compartido/aplicacion`, y crear `GeneradorDeTokensAleatorios`. Verificar que las pruebas del avance 4 y la revisión de arquitectura siguen en verde.

## 2. Ingreso y sesiones

- [ ] 2.1 Crear en `administracion/dominio` `Rol`, `Operacion`, la matriz `puede`, las reglas del PIN y `Sesion` con su vencimiento de 12 horas. Escribir primero «Matriz de permisos completa» con las 18 combinaciones. Verificar con pruebas unitarias de las reglas del PIN y del vencimiento.
- [ ] 2.2 Crear `ResumidorDePinScrypt` con el formato versionado, comparación en tiempo constante y resumen ficticio. Verificar con pruebas que comparan un PIN correcto, uno incorrecto y un resumen con otro costo.
- [ ] 2.3 Escribir primero «Personal para el ingreso», «Ingreso con PIN», «PIN incorrecto», «Sesión guardada como resumen», «Sesión vencida», «Sesión de otro negocio», «Sesión sin token» y «Cierre de sesión». Crear los casos de uso, los repositorios Prisma, `autenticarPersonal`, las rutas `acceso`, `sesiones` y `sesion`, y su contrato OpenAPI con `sesionDePersonal`. Verificar con las pruebas de integración.
- [ ] 2.4 Escribir primero «Bloqueo tras cinco intentos» e «Intentos fallidos en paralelo». Implementar el contador atómico, la respuesta 429 con `retry-after` y el límite de 20 ingresos por minuto por IP. Verificar con las pruebas y que la bitácora no muestra PIN ni tokens.

## 3. Personal y permisos

- [ ] 3.1 Escribir primero «Lista del personal sin PIN», «Alta de personal», «Nombre de personal repetido», «PIN demasiado simple», «PIN restablecido» y «Personal desactivado sin acceso». Crear las rutas de personal con `exigirPermiso('configurar-catalogo-y-personal')` y su contrato. Verificar con las pruebas de integración.
- [ ] 3.2 Escribir primero «Último administrador protegido» y «Dos administradores a la vez». Implementar el bloqueo `FOR UPDATE` de los administradores activos. Verificar que la prueba concurrente pasa en tres ejecuciones seguidas.
- [ ] 3.3 Escribir primero «Operación sin permiso», «Rol cambiado sin volver a ingresar» y «Operación repetida tras revocar» con cien solicitudes simultáneas. Crear `exigirPermiso` con 403 `permiso-denegado` y la revocación de sesiones de otra persona. Verificar con las pruebas y registrar EQ02 en `08-escenarios-atributos-calidad.md`.

## 4. Mesas

- [ ] 4.1 Escribir primero «Lista de mesas», «Alta de mesa», «Nombre de mesa repetido», «Código QR regenerado» y «Mesa desactivada». Crear los casos de uso de mesas en `pedidos`, sus rutas protegidas y su contrato. Verificar con las pruebas de integración contra `/mesa` y `/pedidos`.
- [ ] 4.2 Regenerar los tipos del frontend y actualizar `diseño-interno-de-modulos.md` con el módulo Administración, sus rutas y la regla de permisos. Verificar que la tabla de rutas coincide con `openapi.yaml`.

## 5. Web del personal

- [ ] 5.1 Agregar a `src/lib/api.ts` las funciones de acceso, sesión, personal y mesas con `Authorization: Bearer`. Verificar en `tests/lib/api.test.ts` las cabeceras, el 401 y el 429.
- [ ] 5.2 Escribir primero «PIN incorrecto en la web» y «Sesión perdida vuelve al ingreso» y, en Playwright, «Ingreso desde la web». Extender el `proxy` a `/personal`, y crear `SesionDelPersonal` e `IngresoConPin` según la guía visual. Verificar con `npm test` y `npm run e2e`.
- [ ] 5.3 Escribir primero «Panel según el rol» y «QR regenerado con confirmación» y, en Playwright, «Mesa nueva lista para pedir». Crear `PanelDelPersonal`, `MesasDelNegocio` y `CodigoQr` con `uqr` y su hoja de impresión. Verificar con `npm test` y `npm run e2e`.
- [ ] 5.4 Escribir primero «Alta de personal en la web». Crear `PersonalDelNegocio` con alta, rol, activación, PIN nuevo y cierre de sesiones. Verificar con `npm test`.

## 6. Cierre

- [ ] 6.1 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva. Verificar que todos los escenarios tienen prueba y que `openspec validate --all --strict` pasa.
- [ ] 6.2 Ejecutar `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`. La carta debe conservar LCP ≤ 2,5 s y accesibilidad ≥ 0,9. Verificar que todo queda en verde.

## Workflow follow-up

- Verificar el cambio con OpenSpec y archivarlo.
- Revisar el trabajo `recorridos` en GitHub Actions con los recorridos nuevos.
