# Tasks

Las rutas del backend son relativas a `backend/src/modulos/plataforma/` salvo que digan otra cosa. Cada prueba de escenario lleva el nombre exacto del escenario.

## 1. Esquema y contrato

- [x] 1.1 Escribir primero «Registro de negocios sin borrado» en `backend/tests/integracion/aislamiento-por-negocio.test.ts`, junto a «Tablas de negocio con RLS forzado». Crear el cambio de esquema con `npm run esquema:nuevo -- --name plataforma_de_negocios` en `backend/prisma/cambios-de-esquema/` y actualizar `backend/prisma/esquema/plataforma.prisma`, según la decisión 1 del diseño. Verificar con `npm run test:integracion -- aislamiento-por-negocio` en `backend`, después de `npm run esquema:aplicar`.
- [x] 1.2 Agregar a `backend/openapi/openapi.yaml` lo de la decisión 11 del diseño y sumar sus cuatro rutas, en el orden del archivo, a la lista de «Contrato legible por máquinas» en `backend/tests/unidad/contrato.test.ts`. Regenerar `frontend/src/lib/tipos-api.ts` con `npm run tipos:api` en `frontend`. Verificar con `npm run test:unidad -- contrato` en `backend` y `npm run typecheck` en `frontend`.

## 2. Dominio de la plataforma

- [x] 2.1 Escribir primero «Vigencia según la fecha de pago» en `backend/tests/unidad/plataforma/vigencia.test.ts`, y en `backend/tests/unidad/plataforma/alta-de-negocio.test.ts` las pruebas de los doce subdominios reservados, del nombre y del tipo. Ampliar `dominio/subdominio.ts` y crear `dominio/alta-de-negocio.ts`, `dominio/vigencia.ts` y `dominio/operador.ts` según la decisión 4. Verificar con `npm run test:unidad -- plataforma` en `backend`.

## 3. Ingreso del operador

- [x] 3.1 Agregar `OPERADORES_DE_PLATAFORMA` según la decisión 2: `leerConfiguracion`, `DependenciasDeApp.configuracion` y `crearAppDePrueba`. Sumarla a `backend/.env.example` con `lucia@venddy.test`, que la integración continua copia a `.env` para Newman y Playwright, y documentarla en `README.md` con la recomendación de la verificación en dos pasos. Verificar con una prueba nueva en `backend/tests/unidad/configuracion.test.ts`: `" Lucia@Venddy.test,lucia@venddy.test "` da `['lucia@venddy.test']`, la variable ausente da `[]` y un correo inválido lanza `ConfiguracionInvalida`.
- [x] 3.2 Escribir primero los nueve escenarios de `acceso-del-operador` en `backend/tests/integracion/acceso-del-operador.test.ts`, con las credenciales de `backend/tests/ayuda/google-de-prueba.ts`. Crear `aplicacion/puertos.ts`, `aplicacion/operadores.casos-de-uso.ts`, `infraestructura/repositorio-de-sesiones-de-operador.prisma.ts`, `presentacion/autenticacion-de-operador.ts` y las rutas de acceso y sesión en `presentacion/plataforma.rutas.ts`. En `backend/src/app.ts`, crear el verificador una vez y entregarlo a `fidelidad` y a `plataforma` (decisión 3). Verificar con `npm run test:integracion -- acceso-del-operador` y `npm run test:unidad -- arquitectura` en `backend`.

## 4. Registro de negocios

- [x] 4.1 Crear `aplicacion/contratos-de-plataforma.ts` en `backend/src/modulos/administracion/` y en `backend/src/modulos/pedidos/`, con `RepositorioDeSesiones.revocarDelNegocio`, los tipos en sus `index.ts` y las implementaciones devueltas por `crearModuloAdministracion` y `crearModuloPedidos` (decisión 5). Escribir `backend/tests/unidad/alta-del-administrador.test.ts`: `preparar` con el PIN `123456` lanza `pin-demasiado-simple` sin llamar a `ResumidorDePin.resumir`. Verificar con `npm run test:unidad -- alta-del-administrador` y `npm run test:unidad -- arquitectura`.
- [x] 4.2 Escribir primero, en `backend/tests/integracion/negocios-de-la-plataforma.test.ts`, los escenarios de `negocios-de-la-plataforma` salvo «Vigencia según la fecha de pago» y «Registro de negocios sin borrado». Crear `aplicacion/negocios.casos-de-uso.ts`, ampliar `dominio/negocio.ts` e `infraestructura/repositorio-de-negocios.prisma.ts`, sumar las rutas de negocios a `presentacion/plataforma.rutas.ts` y conectar los contratos y `app.use(plataforma.rutas)` en `backend/src/app.ts`. «Alta interrumpida sin restos» falla como indica la decisión 5. Verificar con `npm run test:integracion -- negocios-de-la-plataforma` en verde tres veces seguidas, por «Altas simultáneas con el mismo subdominio».
- [x] 4.3 Agregar a `backend/tests/api/venddy.postman_collection.json` la carpeta «Plataforma da de alta un negocio»: ingreso local de Lucía, alta con un subdominio generado en la propia carpeta, ingreso de la administradora con su PIN, suspensión y carta con 404. Verificar con `npm run test:unidad -- recorridos-de-la-api`, que exige la colección sin datos fijos, y con `npm run recorridos:api` contra la API en marcha.
- [x] 4.4 Documentar el módulo `plataforma`, sus siete rutas y `sesiones_de_operador` en `docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md` y `docs/03-diseño-de-software/diseño-interno/base-de-datos-y-cache.md`. En `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`, sumar la plataforma a lo medido en EQ01 y EQ02 y registrar con fecha, entorno y commit: en EQ01, «Sesión del personal en la plataforma»; en EQ02, «Sesión del operador cerrada», «Operador retirado de la lista» y «Suspensión de un negocio», con 0 operaciones aceptadas. Verificar que cada operación de la decisión 11 aparece en la tabla de rutas y que cada escenario citado existe en `openspec`.

## 5. Web de la plataforma

- [x] 5.1 Escribir primero «Plataforma fuera del dominio raíz» en `frontend/tests/lib/subdominio.test.ts`: `proxy` responde 404 en `dulce-portal.localhost:3000/plataforma` y sigue en `localhost:3000/plataforma`. Agregar `/plataforma` a `frontend/src/proxy.ts` según la decisión 9, y `sugerirSubdominio` a `frontend/src/lib/subdominio.ts`, con su prueba en el mismo archivo. Verificar con `npm test -- tests/lib/subdominio` en `frontend`.
- [x] 5.2 Escribir primero los cuatro escenarios de «Ingreso a la plataforma en la web» en `frontend/tests/plataforma/ingreso-web.test.tsx`, con `@/lib/api-de-plataforma` simulado como `@/lib/api-de-clientes` en `frontend/tests/cuenta/cuenta-web.test.tsx`. El `noindex` se comprueba con el `metadata` de la página. Crear `frontend/src/app/plataforma/page.tsx`, `frontend/src/componentes/plataforma/sesion-de-plataforma.tsx`, `ingreso-de-plataforma.tsx` y `frontend/src/lib/api-de-plataforma.ts`. Verificar con `npm test -- tests/plataforma/ingreso-web`.
- [x] 5.3 Escribir primero «Negocios en la plataforma», «Buscar un negocio en la plataforma», «Mes pagado desde la plataforma» y «Suspensión confirmada en la plataforma» en `frontend/tests/plataforma/negocios-web.test.tsx`, con el reloj fijo en el 11/12/2026 de Lima. Crear `negocios-de-la-plataforma.tsx` y `vigencia.ts` en `frontend/src/componentes/plataforma/`. Verificar con `npm test -- tests/plataforma/negocios-web`.
- [x] 5.4 Escribir primero «Subdominio sugerido desde el nombre», «Alta de un negocio en la web» y «Subdominio ocupado en la web» en `frontend/tests/plataforma/alta-web.test.tsx`. Crear `frontend/src/componentes/plataforma/alta-de-negocio.tsx` con el PIN sugerido y «Copiar datos». Verificar con `npm test -- tests/plataforma/alta-web` y en el navegador a 390 y 1280 px, según la decisión 10 del diseño.
- [x] 5.5 Escribir «Del alta al primer ingreso del administrador» en `frontend/e2e/plataforma.spec.ts`: abre `http://localhost:3000/plataforma`, entra como Lucía, crea un negocio y entra a `http://<subdominio>.localhost:3000/personal` con `ingresarComo` de `frontend/e2e/ayuda/personal.ts`. Verificar con `npm run e2e -- plataforma` en `frontend`, con la API y la web en marcha.

## 6. Cierre

- [x] 6.1 Ejecutar `openspec validate --all --strict` y `npm run verificar` en `backend` y en `frontend`. Verificar que todo queda en verde, incluida la prueba de trazabilidad de los escenarios.

## Workflow follow-up

- Definir `OPERADORES_DE_PLATAFORMA` en Render con el correo de cada operador antes de desplegar.
- Pasar la web a un plan comercial de Vercel antes del primer cobro real a un negocio.
- Archivar el cambio después de verificarlo.
