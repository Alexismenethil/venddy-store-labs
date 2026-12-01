# Tasks

## 1. Esquema y datos

- [x] 1.1 Agregar el enum `TipoDeNegocio` y `Negocio.tipo` en `plataforma.prisma`, y volver opcionales y sin valor por defecto las cuatro preferencias de `TemaDeCarta`. Crear el cambio de esquema `tema_por_defecto` sin reescribir filas. Verificar aplicándolo sobre la base con datos de demostración: `cafe-alameda` conserva su tema y ambos negocios quedan como `cafeteria`.
- [x] 1.2 Actualizar `datos-de-demostracion.ts`: los dos negocios como `cafeteria`, `dulce-portal` solo con la paleta `oceano` y `cafe-alameda` sin cambios. Verificar repitiendo la semilla sin errores.

## 2. Tema por defecto

- [x] 2.1 Escribir primero «Restaurante sin preferencias» y «Elección parcial del negocio», y actualizar «Preferencias vacías» a fondo `liso`. Hacer que `resolverTema` reciba el tipo de negocio y aplique los nuevos valores por defecto. Verificar con las pruebas unitarias del tema.
- [x] 2.2 Escribir primero «Carta de un restaurante» y actualizar «Negocio sin tema guardado». Leer `tipo` en el repositorio de la carta y pasarlo a `Carta`; convertir los NULL del tema en preferencias ausentes. Verificar con las pruebas de integración y que la caché de la carta sigue pasando sus escenarios.

## 3. Web y cierre

- [x] 3.1 Regenerar `tests/fixtures/paletas.json` desde la API. Llevar el personalizador de `/guia-visual` a fondo liso, declarar `papel` en la prueba del grano y esperar `oceano` en «Carta en su subdominio». Verificar con `npm test` y `npm run e2e`.
- [x] 3.2 Subir el mínimo de «Escenarios del repositorio cubiertos», y ejecutar `openspec validate --all --strict` y `npm run verificar` en backend y frontend. Verificar que todo queda en verde.
