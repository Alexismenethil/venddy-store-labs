# Design

## Context

El backend solo tiene `compartido`; este cambio crea el primer módulo de negocio, catálogo y carta. No existe frontend: el Sprint 1 eligió Next.js y React con la web separada de la API (RC02, ADR-006). La composición de la carta toma una guía editorial ya probada en un negocio real: papel, jerarquía editorial, arcos, filetes, mucho aire, dos platos por fila en el teléfono y el primero de cada sección a fila completa. Los colores son nuevos y propios de Venddy. Ver `proposal.md`.

## Goals / Non-Goals

**Goals:**

- Un solo motor de temas en el servidor: la API valida y resuelve; el navegador solo aplica.
- Contraste comprobable con pruebas, incluidas combinaciones al azar.
- Componentes de carta que cambian de identidad sin cambiar su código.

**Non-Goals:**

- Guardar el tema del negocio (avance 2) y subir imágenes (avance 8).
- Interacciones de pedido: hoja del producto, carrito y animaciones (avances 3 y 4).
- Modo oscuro según el sistema del comensal: el tema oscuro es una paleta que elige el negocio.

## Decisions

### 1. Motor en el dominio del catálogo

```text
backend/src/modulos/catalogo/
├── dominio/tema/        color.ts (sRGB, OKLCH, contraste, ajuste), paletas.ts, tema.ts
├── aplicacion/          ConsultarPaletasCasoUso y PrevisualizarTemaCasoUso
├── presentacion/        temas.rutas.ts
├── catalogo.modulo.ts   composición del módulo
└── index.ts             API pública: tipos y resolverTema para la carta del avance 2
```

El dominio no importa paquetes; las rutas reciben solo datos ya validados por el contrato. Alternativa descartada: motor en el frontend, que impediría al servidor validar el tema que guarde el administrador y crearía dos fuentes de verdad.

### 2. Contraste WCAG 2.2 con ajuste en OKLCH

El contraste usa la luminancia relativa de WCAG 2.2. Si un color queda por debajo del mínimo, el motor ajusta la luminosidad L de OKLCH en pasos de 0,01, conserva el tono y reduce el croma cuando sea necesario para obtener un color sRGB. Se comprueba el contraste después de convertir y redondear a hexadecimal. Si el fondo no admite tinta de 7:1 (luminancia relativa mayor que 0,10 y menor que 0,30), se aclara u oscurece hasta que el color final sí la admita. Blanco y negro puros quedan disponibles como límites de luminancia.

### 3. Roles del tema

| Token | Uso | Garantía |
|---|---|---|
| `fondo` | Papel de la carta | Admite tinta de 7:1 |
| `superficie` | Tarjetas y hojas | Conserva los mínimos de los roles que se pintan sobre ella. Si la variante no los cumple, usa el fondo. |
| `tinta` | Texto | 7:1 sobre el fondo y la superficie |
| `tintaSuave` | Descripciones | 4.5:1 sobre el fondo y la superficie |
| `linea` | Filetes y bordes | Decorativo |
| `marca` | Relleno: botón principal, sección activa | `sobreMarca` 4.5:1 |
| `sobreMarca` | Texto sobre la marca | Blanco o `#121212` si alcanza 4.5:1, con negro puro como respaldo |
| `marcaTexto` | Títulos y precios | 4.5:1 sobre el fondo y la superficie |
| `acento` | Insignias, ornamentos y foco | 3:1 sobre el fondo y la superficie donde se use |
| `sobreAcento` | Texto sobre el acento | 4.5:1 |

Separar `marca` de `marcaTexto` deja a un negocio con marca amarilla sus botones amarillos y, a la vez, precios legibles.

### 4. Paletas predefinidas

| Id | Fondo | Marca | Acento | Pensada para |
|---|---|---|---|---|
| `venddy` | `#F8F6F1` | `#123E7C` | `#008475` | Por defecto; azul y menta de la marca Venddy |
| `terracota` | `#FBF4EC` | `#9A3412` | `#B7791F` | Comida criolla y parrillas |
| `bosque` | `#F5F2E9` | `#1E4D3A` | `#A8741A` | Cafés y heladerías |
| `ciruela` | `#FBF6F4` | `#6B2140` | `#C2553A` | Postres |
| `oceano` | `#F2F7F7` | `#0F4C5C` | `#C2410C` | Cevicherías |
| `carbon` | `#16161A` | `#F2B705` | `#FF6B4A` | Nocturno |

Las seis se calcularon con el mismo motor y no necesitan ajustes.

### 5. Tipografías

| Id | Display | Texto |
|---|---|---|
| `editorial` | Playfair Display | Montserrat |
| `moderna` | Bricolage Grotesque | Inter |
| `clasica` | Cormorant Garamond | Source Sans 3 |
| `redonda` | Fredoka | Nunito |

Todas con licencia OFL. `next/font` descarga los archivos al compilar y los sirve desde el mismo dominio. La precarga se desactiva para las fuentes configurables. El navegador solicita las familias que usa la vista.

### 6. Forma de foto y fondo

`arco` usa el radio superior completo, la firma de la guía editorial. `redondeada` y `recta` cubren otros estilos. El fondo puede ser `liso`, `papel` (grano sutil con un SVG en línea de menos de 1 KB) o `foto` (imagen del negocio bajo un velo del color de fondo). Para el velo, se comprueban los mínimos de los roles que se pintan directamente encima al mezclar en sRGB con negro y con blanco. Ambos extremos deben quedar del mismo lado de la luminancia de cada rol comparado para garantizar el contraste también con tonos intermedios. Si hace falta, se usa un velo opaco. El grano y el estado «Agotado» se aplican de forma que se conserven los mínimos del texto y los controles.

### 7. Contrato y API

OpenAPI 3.1.1 define `PreferenciasDeTema` (colores con `^#[0-9A-Fa-f]{6}$` y catálogos cerrados), `TemaResuelto` y `Ajuste`, con `GET /api/v1/temas/paletas` (200) y `POST /api/v1/temas/vista-previa` (200 y 400). El validador del contrato rechaza formatos y opciones desconocidas antes del caso de uso; el límite general de solicitudes también aplica.

### 8. Frontend

```text
frontend/
├── src/app/                 layout con las fuentes, globals.css y guia-visual/
├── src/componentes/carta/   rejilla, tarjeta, foto, precio y pestaña de sección
├── src/componentes/tema/    TemaDeCarta: variables CSS desde el tema resuelto
├── src/lib/                 cliente de la API y tipos generados del contrato
└── tests/                   Jest y Testing Library
```

Tailwind CSS 4 declara los tokens en `@theme` apuntando a variables `--tema-*`, y `TemaDeCarta` las fija en su contenedor. Los componentes usan clases como `bg-fondo` o `text-marca-texto`, nunca valores hexadecimales. `openapi-typescript` genera los tipos desde `backend/openapi/openapi.yaml`, así el contrato manda de punta a punta.

`/guia-visual` es un Server Component que lee las paletas en cada solicitud, nunca al compilar, y muestra un estado vacío si la API no responde. El personalizador es un Client Component que recibe la función de vista previa por inyección, lo que permite probarlo sin red. El contenido de ejemplo de la guía vive en su propio archivo y no es dato de negocio.

Alternativas descartadas: CSS en JavaScript, que tiene costo en el servidor y en el navegador, y Storybook, otra herramienta para lo que `/guia-visual` resuelve dentro de la propia aplicación.

### 9. Pruebas y trazabilidad

En el backend, el dominio se prueba con unidad, incluidas 500 combinaciones al azar con semilla fija para que el resultado sea reproducible; las rutas se prueban con supertest. En el frontend, Jest 30 corre con `next/jest`, jsdom y Testing Library. jsdom no calcula el diseño, así que la rejilla y el área táctil se verifican por las clases declaradas; la revisión visual con capturas queda como evidencia del avance, y Playwright con Lighthouse llega con la carta (avance 3). La revisión de trazabilidad suma `frontend/tests`.

### 10. Integración continua

Se agrega un trabajo `frontend` con `npm ci`, regeneración de tipos (falla si cambian), `tsc`, `biome ci`, Jest y `next build`. El trabajo `imagen` depende de `especificaciones`, `backend` y `frontend`.

## Risks / Trade-offs

- Ajustar un color cambia la marca elegida → cada ajuste se informa, y el relleno conserva el color original siempre que su texto alcance 4.5:1.
- jsdom verifica las clases. En este avance se comprueban los tamaños y el contraste en el navegador. Las mediciones de la carta con Lighthouse quedan para el avance 3 (EQ04, EQ13).
- `next/font` necesita red al compilar → ocurre en CI y en la máquina de desarrollo; el comensal no depende de Google.
- Cuatro pares tipográficos. La carta usa `display: swap` y el subconjunto latino del par seleccionado.
- La guía depende de la API → muestra un estado vacío claro si no responde.
