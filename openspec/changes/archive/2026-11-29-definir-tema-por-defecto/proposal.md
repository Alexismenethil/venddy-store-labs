# Proposal

## Why

El dueño del producto fijó el tema por defecto de toda carta nueva:
- foto en arco si el negocio es una cafetería, y redondeada si es un restaurante;
- tipografía editorial y fondo liso.

Cada negocio puede cambiarlo después. Hoy el sistema no distingue el tipo de negocio y su fondo por defecto es `papel`. El negocio de ejemplo pasa a la paleta Océano.

La decisión toca HU02 / RF-02 (presentación del negocio), RF-01 (la carta del negocio correcto) y la guía visual del avance 1. También sirve a AC11, porque una carta de restaurante con fotos de platos se lee mejor en rectángulos redondeados que en arcos.

## What Changes

- **Tipo de negocio:** cada negocio guarda `cafeteria` o `restaurante`. Los negocios existentes quedan como `cafeteria`.
- **Tema por defecto:** paleta `venddy`, tipografía `editorial`, fondo `liso`, y foto `arco` para una cafetería o `redondeada` para un restaurante.
- **Preferencias como elecciones:** las preferencias guardadas dejan de tener valores por defecto en la base. Lo que el negocio no eligió se resuelve en el dominio según su tipo, así que un cambio de tipo mueve la forma por defecto sin tocar sus elecciones.
- **Paletas y vista previa:** el catálogo de paletas y la vista previa resuelven con fondo `liso`. La vista previa usa la forma de una cafetería salvo que se pida otra.
- **Demostración:**
  - `dulce-portal` (crepes y helados) es una cafetería con la paleta Océano y todo lo demás por defecto;
  - `cafe-alameda` conserva carbón, moderna y redondeada como ejemplo de un tema personalizado.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `tema-de-la-carta`: el tema por defecto depende del tipo de negocio y usa fondo liso; las preferencias no elegidas siguen ese valor.
- `negocio-por-subdominio`: el negocio registra su tipo, que llega a la carta a través de su tema.

## Impact

- **Backend:**
  - `plataforma.prisma`: enum `tipo_de_negocio` y columna `tipo` en `negocios`;
  - `catalogo.prisma`: las columnas de `temas_de_carta` pasan a opcionales y sin valor por defecto;
  - cambio de esquema `tema_por_defecto`, que conserva las elecciones de las filas existentes;
  - `resolverTema` recibe el tipo de negocio, y el repositorio de la carta lo lee junto al tema;
  - `datos-de-demostracion.ts`: tipo de cada negocio y Océano en `dulce-portal`.
- **Frontend:**
  - `tests/fixtures/paletas.json` se regenera desde la API;
  - la prueba del grano declara su fondo `papel`;
  - la guía visual parte de fondo liso;
  - el recorrido «Carta en su subdominio» espera `oceano`.
- **Trazabilidad:** RF-01, RF-02; HU02; AC11; ADR-005; avance 1 (`definir-guia-visual`).
- **Fuera de alcance:**
  - registrar negocios y elegir su tipo desde una pantalla (RF-11, iteración 2);
  - editar el tema desde el panel del administrador (avance 8, con el catálogo).
