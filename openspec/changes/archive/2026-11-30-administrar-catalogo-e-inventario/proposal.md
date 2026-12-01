# Proposal

## Why

La carta, el pedido, la cocina y la caja ya funcionan, pero el catálogo y el stock solo cambian con la semilla. El administrador no puede corregir un precio, subir una foto ni marcar un producto agotado. La carta tampoco mira el stock: un producto en cero se ve disponible hasta que la API rechaza el pedido. Este avance cubre:
- **RF-02 / HU02:** administrar el catálogo con foto, descripción, variantes (tamaño, sabor y topping), precios y disponibilidad, con permisos. El cambio autorizado afecta solo a su negocio y aparece en la carta en 20 s o menos.
- **RF-09 / HU09:** controlar el stock por producto y topping, sin recetas, con ajustes y movimientos trazables. No se acepta stock negativo ni ajustes sin permiso, y se conservan autoría y negocio.
- **AC03 / EQ03:** 0 stock negativo y 0 cambios parciales, también con ajustes y pedidos simultáneos.
- **AC01 / EQ01 y AC02 / EQ02:** cada negocio cambia solo lo suyo. La matriz ya reserva «ajustar stock» y «configurar catálogo y personal» al administrador.
- **ADR-003:** la caché de la carta se invalida por negocio al cambiar el catálogo, y PostgreSQL sigue confirmando precio y stock (RC07).
- **ADR-007:** Catálogo e Inventario escriben cada uno sus tablas.
- **RC08 / DA07:** las fotos van a un almacenamiento de objetos y PostgreSQL guarda solo su dirección.

## What Changes

- **Catálogo administrable:**
  - secciones: crear, renombrar, ocultar, ordenar y eliminar si están vacías;
  - productos: nombre, descripción, sección, tamaños con precio, sabores y toppings (incluidos o con precio), ocultar, marcar agotado, ordenar y eliminar si nunca tuvieron stock controlado;
  - sabores y toppings del negocio: crear, editar, marcar agotados y eliminar si nadie los usa;
  - versión por producto: guardar con datos viejos se rechaza en lugar de pisar el cambio de otro administrador;
  - la carta del negocio se invalida después de cada cambio confirmado.
- **Fotos:**
  - el navegador recorta la foto con el encuadre de la carta (4:5 para productos y 1:1 para sabores) antes de subirla;
  - la API acepta JPEG, PNG o WebP de hasta 8 MB, la gira según su orientación, la reencuadra, la convierte a WebP y le quita los metadatos;
  - cada foto se guarda con un nombre nuevo, así que las anteriores siguen disponibles para los pedidos que las muestran;
  - el almacenamiento es un puerto: en el Sprint 2 escribe en disco y la API lo sirve; en el Sprint 3 se agrega R2.
- **Apariencia de la carta:** el administrador guarda paleta, colores, tipografía, forma de foto, fondo y foto de fondo, con las mismas garantías de contraste de la vista previa.
- **Control de stock:**
  - se activa por producto o topping con una cantidad inicial, y se puede desactivar sin perder el historial;
  - ajustes con tipo: conteo (la cantidad que hay), entrada o merma, con nota opcional y autor;
  - cada ajuste lleva una clave de idempotencia, y una merma mayor que lo disponible se rechaza;
  - historial con los pedidos, las devoluciones y los ajustes, cada uno con su autor;
  - un producto o topping controlado en cero aparece agotado en la carta.
- **Web del administrador**, según la guía visual:
  - vista Carta con secciones, productos, editor con recortador de foto, sabores, toppings y apariencia;
  - vista Stock con filtro de agotados, pasos rápidos de una unidad, hoja de ajuste e historial.

## Capabilities

### New Capabilities

- `administracion-del-catalogo`: secciones, productos, variantes, sabores, toppings y disponibilidad, con permisos, versión e invalidación de la carta.
- `fotos-del-catalogo`: subida, normalización y almacenamiento de las fotos de productos, sabores y fondo.
- `control-de-existencias`: activación del control, ajustes idempotentes, historial y stock nunca negativo.
- `catalogo-web`: vista Carta del administrador con editor, recortador de foto, opciones y apariencia.
- `inventario-web`: vista Stock del administrador con ajustes e historial.

### Modified Capabilities

- `personal-web`: el panel del administrador suma Carta y Stock.
- `carta-publica`: un producto o topping con stock controlado en cero aparece agotado.
- `tema-de-la-carta`: el administrador guarda el tema de su negocio.

## Impact

- **Backend:**
  - `catalogo` suma la administración del catálogo, el guardado del tema y las fotos, con los puertos `ProcesadorDeFotos` y `AlmacenDeFotos`;
  - `inventario` suma el control, los ajustes, el historial y el contrato `ConsultaDeExistencias`, que la carta usa para marcar agotados;
  - `app.ts` pasa a Inventario la invalidación de la carta, para que Inventario no importe Catálogo;
  - dependencia nueva: `sharp`;
  - configuración nueva: `DIRECTORIO_DE_FOTOS` y `URL_PUBLICA_DE_FOTOS`, con un volumen en `compose.yaml`;
  - esquema: cambio `catalogo_e_inventario` con la versión del producto, la existencia activa, los movimientos `conteo`, `entrada` y `merma` sin reserva, la nota, la clave y la huella del ajuste, y el índice del historial;
  - `openapi.yaml`: 28 operaciones y 16 problemas nuevos.
- **Frontend:**
  - `src/componentes/catalogo/`, `src/componentes/inventario/`, `src/lib/api-de-catalogo.ts` y `src/lib/api-de-inventario.ts`;
  - el personalizador de la guía visual pasa a `src/componentes/tema/` para reutilizarse en la apariencia;
  - `images.remotePatterns` admite la dirección pública de las fotos.
- **Pruebas:**
  - Jest con las reglas del catálogo y de los ajustes;
  - integración con PostgreSQL y `sharp` reales para el catálogo, las fotos, el aislamiento, los permisos, la versión y los ajustes concurrentes con pedidos;
  - Playwright: un producto agotado desde la web aparece así en la carta, y un conteo desde la vista Stock.
- **Documentación:**
  - administración del catálogo, fotos y stock en `docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md`;
  - EQ03 del stock y el tiempo de RF-02 en `docs/01-analisis-de-sistema/08-escenarios-atributos-calidad.md`.
- **Trazabilidad:** RF-02 y RF-09; HU02 y HU09; AC01, AC02 y AC03; EQ01, EQ02, EQ03 y EQ04; DA01, DA02, DA06 y DA07; RC07 y RC08; ADR-003, ADR-005 y ADR-007.
- **Fuera de alcance:**
  - R2, la CDN y el respaldo privado de las fotos (RC08, DA07): se conectan al desplegar en el Sprint 3, con el mismo puerto;
  - recetas, proveedores, compras, stock mínimo y alertas;
  - promociones y etiquetas de producto;
  - ordenar sabores y toppings, que siguen el orden de alta;
  - datos del negocio, planes y subdominio (RF-11, iteración 2), y reportes (RF-10);
  - la validación y el cierre del Sprint 2 (avance 9).
