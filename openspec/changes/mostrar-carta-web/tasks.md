# Tasks

## 1. Herramientas y trazabilidad

- [ ] 1.1 Instalar en el frontend `@playwright/test` 1.65.1 y `@lhci/cli` 0.16.1 con versión exacta, con los scripts `e2e` y `lighthouse`; verificar que `npx playwright --version` y `npx lhci --version` responden.
- [ ] 1.2 Crear `frontend/playwright.config.ts` (Chromium, perfil de teléfono, `testDir: 'e2e'`, informe HTML) y excluir `playwright-report/`, `test-results/` y `.lighthouseci/` de git y de Biome; verificar que `npm test` y `npx biome ci .` siguen en verde.
- [ ] 1.3 Extender la revisión de trazabilidad a `frontend/e2e/**/*.spec.ts` y cambiar la regla de specs de `openspec/config.yaml` a «su prueba Jest o Playwright»; verificar con «Escenario sin prueba» ampliado a un archivo `.spec.ts`.

## 2. Contrato y tarjeta

- [ ] 2.1 Exportar `CartaPublica`, `SeccionDeCarta` y `ProductoDeCarta` desde `src/lib/api.ts` y agregar `consultarCarta(subdominio)`; verificar en `tests/lib/api.test.ts` la respuesta 200, el 404 y el plazo vencido.
- [ ] 2.2 Escribir primero «Precio desde varios tamaños», «Tarjeta sin tamaños disponibles» y «Producto agotado con tamaños disponibles». Ajustar «Precio en soles», pasar la tarjeta a los tipos del contrato y borrar `componentes/carta/tipos.ts`. Verificar con `npm test`.
- [ ] 2.3 Pasar `ejemplos.ts` y las ayudas de prueba de la guía visual a los tipos del contrato; verificar que `/guia-visual` muestra los mismos ejemplos y que `npm run typecheck` pasa.
- [ ] 2.4 Agregar el botón «Ver <producto>» que cubre la tarjeta, con el «+» de la guía como señal visual, solo cuando se pasa `alElegir`; verificar con pruebas de su nombre accesible y su área táctil mínima.

## 3. Subdominio y página de la carta

- [ ] 3.1 Escribir primero «Subdominio reservado» y las pruebas de la regla (puerto, sufijo, reservados y consulta conservada); crear `src/lib/subdominio.ts` y `src/proxy.ts`, y agregar `DOMINIO_RAIZ` a `frontend/.env.example`; verificar con `npm test`.
- [ ] 3.2 Escribir primero «API sin respuesta»; crear `leerCarta` con `cache` de React y sus tres estados, la página con `<Suspense>` y esqueleto, `not-found.tsx`, `CartaNoDisponible` y `error.tsx` con `retry()`; verificar con `npm test`.
- [ ] 3.3 Componer la carta según la guía visual (`h1` con el nombre del negocio, cabecera de sección, rejilla y tema), con `generateMetadata` y solo la primera foto con `fetchPriority="high"`; verificar con una prueba de la composición y de la foto prioritaria.

## 4. Navegación por secciones

- [ ] 4.1 Dar a `PestanaDeSeccion` un modo enlace con `aria-current` y miniatura, sin romper el modo botón; verificar con las pruebas de ambos modos.
- [ ] 4.2 Escribir primero «Enlace a cada sección»; crear `NavegacionDeSecciones` fija con `IntersectionObserver`, `scroll-margin-top` y movimiento reducido; verificar con `npm test`.

## 5. Hoja de producto

- [ ] 5.1 Escribir primero «Hoja con variantes»; crear el contenido de `HojaDeProducto` según la guía (foto con degradado y título, cerrar arriba a la izquierda, tamaños, sabores y toppings); verificar con `npm test`.
- [ ] 5.2 Abrir la hoja con `showModal()` y `?producto` por `pushState`, cerrarla con Escape, con el botón y con atrás, y devolver el foco a la tarjeta; verificar con «Cerrar la hoja con Escape», «Atrás cierra la hoja» y «Hoja desde un enlace» en `frontend/e2e/hoja-de-producto.spec.ts`, contra la API con la semilla.

## 6. Recorridos y Lighthouse

- [ ] 6.1 Escribir en `frontend/e2e/carta.spec.ts` «Carta en su subdominio», «Carta no encontrada» y «Sección actual marcada»; verificar con `npm run e2e`.
- [ ] 6.2 Crear `frontend/lighthouserc.json` con tres corridas por URL y umbrales que usen la mediana. Agregar la prueba «Umbrales de Lighthouse» y verificar con `npm test` y `npm run lighthouse` sobre la compilación de producción.
- [ ] 6.3 Registrar EQ04 (LCP) y EQ13 (accesibilidad) con fecha, entorno, commit y resultados en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`; verificar que los valores coinciden con los informes de `.lighthouseci/`.

## 7. Integración continua

- [ ] 7.1 Escribir primero «Recorridos de la carta verificados» y ajustar «Imagen condicionada»; agregar el trabajo `recorridos` a `.github/workflows/ci.yml` y hacer que `imagen` dependa de él; verificar con las pruebas de arquitectura del backend.
- [ ] 7.2 Subir el mínimo de «Escenarios del repositorio cubiertos» a la cantidad nueva; verificar que todos los escenarios tienen prueba y que `openspec validate --all --strict` pasa.
- [ ] 7.3 Ejecutar `npm run verificar` en backend y frontend, `npm run e2e` y `npm run lighthouse`; verificar que todo queda en verde.

## Workflow follow-up

- Verificar el cambio con OpenSpec y archivarlo.
- Revisar el primer resultado del trabajo `recorridos` en GitHub Actions.
