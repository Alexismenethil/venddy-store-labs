# Tasks

## 1. API

- [x] 1.1 Escribir primero «Cupo diario agotado», «Proveedor caído sin consumir el cupo», «Propuesta de negocio desde una descripción», «Lectura de las ventas del periodo» y «Asistente sin clave del proveedor» en `backend/tests/unidad/asistente/asistente.test.ts`. Después, agregar el módulo `asistente` según las decisiones 1 a 3.
- [x] 1.2 Escribir primero «Aviso por correo de un alta propia» en `backend/tests/unidad/asistente/proveedores.test.ts` y los escenarios de alta, portada y lectura en `backend/tests/integracion/asistente-con-ia.test.ts`. Después, agregar la migración, las rutas, el contrato y el cableado según las decisiones 4 y 5. Verificar con `npm run verificar` en `backend`.

## 2. Web

- [x] 2.1 Escribir primero las pruebas de `/crear`, portada, Reportes, Diseño, carta y `/plataforma`. Después, agregar las pantallas, el ícono y la ruta `/crear` solo en el dominio raíz. Verificar con `npm run verificar` en `frontend`.

## 3. Cierre

- [x] 3.1 Ejecutar `openspec validate --all --strict`. Verificar que aprueba.
- [x] 3.2 Aplicar la migración en Supabase, desplegar la API en Render y la web en Vercel. Verificar la portada, `/crear` y la lectura en producción.
