# Design

## Context

`resolverTema` (`modulos/catalogo/dominio/tema/tema.ts`) ya completa con `??` lo que falta en las preferencias. Sin embargo, `temas_de_carta` guarda valores por defecto en la base (`arco`, `papel`, `editorial` y `venddy`), así que hay dos fuentes de la verdad. Además, el negocio no tiene tipo. El cambio deja un solo lugar que decide los valores por defecto: el dominio, con el tipo de negocio como dato.

## Goals / Non-Goals

**Goals:**
- Valores por defecto en un solo lugar: el dominio.
- Tipo de negocio cerrado: `cafeteria` o `restaurante`.
- Conservar lo que cada negocio ya eligió.

**Non-Goals:**
- Pantalla para registrar negocios (RF-11) o editar el tema (avance 8).
- Más tipos de negocio. Un tipo nuevo se agrega al enum y a la regla de forma.

## Decisions

### 1. Tipo de negocio en `plataforma`

- Enum `tipo_de_negocio` con `cafeteria` y `restaurante`.
- Columna `negocios.tipo NOT NULL DEFAULT 'cafeteria'`. El valor por defecto completa las filas existentes; el registro de negocios (RF-11) lo pedirá de forma explícita.

Alternativas descartadas:
- Deducir el tipo de las secciones de la carta: «Helados» o «Platos de fondo» no son una regla confiable.
- Un texto libre de giro: los valores por defecto necesitan un catálogo cerrado.

### 2. Las preferencias son elecciones

Las columnas `paleta`, `tipografia`, `forma_de_foto` y `estilo_de_fondo` de `temas_de_carta` pasan a admitir NULL y pierden su valor por defecto. NULL significa «no elegido».

El cambio de esquema solo quita restricciones: no reescribe filas, así que lo que cada negocio eligió se conserva. El repositorio convierte NULL en `undefined` y el dominio completa:

```ts
export function resolverTema(preferencias: PreferenciasDeTema = {}, tipo: TipoDeNegocio = 'cafeteria') {
  const formaDeFoto = preferencias.formaDeFoto ?? (tipo === 'restaurante' ? 'redondeada' : 'arco');
  const estiloDeFondo = preferencias.estiloDeFondo ?? 'liso';
  // paleta `venddy` y tipografía `editorial`, como hasta ahora
}
```

Alternativa descartada: conservar los valores por defecto en la base y elegir la forma al crear la fila. Habría dos fuentes de la verdad, y cambiar el tipo de negocio no movería la forma.

### 3. Carta, paletas y vista previa

- El repositorio de la carta ya lee el negocio con su tema. Ahora también lee `tipo` y lo pasa a `Carta`, que llama a `resolverTema(tema, tipo)`. El contrato no cambia: la API sigue devolviendo el tema resuelto, y la caché de la carta (20 s) lo guarda igual.
- `ConsultarPaletas` y `PrevisualizarTema` siguen sin negocio y resuelven como una cafetería. Por eso las muestras de paletas salen con fondo liso y foto en arco, y la vista previa respeta la forma que se le pida.

### 4. Demostración y web

- **`datos-de-demostracion.ts`:**
  - `dulce-portal` queda `cafeteria` con `{ paleta: 'oceano' }` y nada más, así que muestra los valores por defecto con la paleta elegida;
  - `cafe-alameda` queda `cafeteria` y conserva carbón, moderna, redondeada y liso, como ejemplo de tema personalizado.
- **Web:** no decide valores por defecto. Cambian `tests/fixtures/paletas.json` (regenerado desde la API), el estado inicial del personalizador de `/guia-visual` (fondo liso) y la prueba del grano, que declara su fondo `papel`.

### 5. Pruebas

- **Unitarias del tema:** «Preferencias vacías», «Restaurante sin preferencias» y «Elección parcial del negocio».
- **Integración de la carta:** «Carta de un restaurante» y «Negocio sin tema guardado», con un restaurante creado en la prueba.
- **Playwright:** «Carta en su subdominio» espera `oceano` en `dulce-portal` y `carbon` en `cafe-alameda`.
- **Esquema:** se aplica sobre la base con datos de demostración, y se comprueba que conserva el tema de `cafe-alameda` y deja ambos negocios como `cafeteria`.

## Risks / Trade-offs

- **[Las cartas en caché cambian de tema durante 20 s tras desplegar]** → Es el plazo de la caché de la carta y no requiere acción.
- **[Un restaurante registrado como cafetería muestra arcos]** → El tipo será obligatorio al registrar negocios (RF-11). Hasta entonces se fija en la semilla o por SQL.

## Migration Plan

1. Cambio de esquema `tema_por_defecto`:
   - crear el enum `tipo_de_negocio`;
   - agregar `negocios.tipo` con `DEFAULT 'cafeteria'`;
   - en `temas_de_carta`, quitar `DEFAULT` y `NOT NULL` de las cuatro preferencias;
   - sin permisos nuevos: `venddy_app` ya lee ambas tablas.
2. Repetir la semilla para llevar `dulce-portal` a Océano.
3. Reversión: volver a poner los valores por defecto antiguos y `NOT NULL`, después de completar los NULL con esos valores.
