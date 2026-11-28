# Tasks

## 1. Motor de temas

- [x] 1.1 Crear `modulos/catalogo/dominio/tema/color.ts` con conversión entre hexadecimal, sRGB y OKLCH, contraste WCAG 2.2 y ajuste de luminosidad con mapeo de gamut; pruebas de unidad con valores de referencia en verde
- [x] 1.2 Crear `paletas.ts` y `tema.ts` con las seis paletas, `resolverTema`, roles, ajuste del fondo de tono medio, ajustes informados y velo; pruebas de los escenarios de `tema-de-la-carta` que no usan HTTP en verde

## 2. API de temas

- [x] 2.1 Agregar `PreferenciasDeTema`, `TemaResuelto`, `Ajuste` y las dos rutas a `openapi.yaml`; prueba "Contrato legible por máquinas" actualizada en verde
- [x] 2.2 Crear los casos de uso, `temas.rutas.ts`, `catalogo.modulo.ts` e `index.ts`, y registrar el módulo en `app.ts`; pruebas "Catálogo de paletas", "Color con formato inválido", "Opción desconocida" y "Vista previa de un tema propio" en verde, y revisión de arquitectura sin violaciones

## 3. Base del frontend

- [x] 3.1 Crear `frontend/` con Next.js 16, React 19, TypeScript 6.0.3, Tailwind CSS 4, Biome 2.6 y Jest 30 con Testing Library; verificar con `npm ci`, `npm run typecheck`, `npm run lint` y `npm run build`
- [x] 3.2 Generar los tipos de la API desde el contrato con `openapi-typescript` y crear el cliente de la API; verificar que el script reproduce el mismo archivo
- [x] 3.3 Cargar las cuatro tipografías con `next/font` y declarar los tokens del tema en `globals.css`, con la regla de movimiento reducido; prueba "Movimiento reducido" en verde

## 4. Componentes de la carta

- [x] 4.1 Crear `TemaDeCarta`, `FotoDeProducto` (forma y respaldo), `Precio`, `TarjetaDeProducto` (agotado), `RejillaDeSeccion` y `PestanaDeSeccion`; pruebas de `guia-visual-de-la-carta`, salvo las de la página, en verde

## 5. Guía visual

- [x] 5.1 Crear la página `/guia-visual` (paletas desde la API y estado vacío si no responde) y el personalizador con la vista previa inyectada; pruebas "Paletas en la guía" y "Personalizador con ajustes" en verde
- [x] 5.2 Revisar la guía en el navegador con la API local. Comprobar la rejilla en móvil y desde 1024 px, el área táctil y el contraste sobre las superficies renderizadas. Guardar una captura por paleta como evidencia fuera del repositorio.

## 6. Integración continua y trazabilidad

- [x] 6.1 Agregar el trabajo `frontend` a `ci.yml`, hacerlo requisito de `imagen` y extender la revisión de trazabilidad a `frontend/tests`. Ejecutar "Frontend verificado" y "Imagen condicionada".
- [x] 6.2 Documentar en el README cómo ejecutar el frontend y abrir la guía visual; verificar los comandos documentados

## 7. Verificación integral

- [x] 7.1 Ejecutar `npm run verificar` en `backend/` y en `frontend/` y `openspec validate --all --strict`; todo en verde

## Workflow follow-up

- Subir la propuesta en su rama. Abrir el pull request hacia `main` cuando la base técnica esté integrada y la implementación pase las pruebas.
- Archivar el cambio después de la revisión.
