# tema-de-la-carta Specification

## Purpose

Permitir que cada negocio dé identidad propia a su carta (colores, tipografía, forma de las fotos y fondo) sin que ninguna combinación vuelva ilegible el texto, partiendo de una identidad Venddy por defecto y de paletas listas para usar.

## Requirements

### Requirement: Tema Venddy por defecto
Sin preferencias del negocio, el sistema SHALL resolver el tema Venddy: paleta `venddy`, tipografía `editorial`, fondo `liso` y foto `redondeada` para cualquier tipo de negocio. Cada opción que el negocio no eligió MUST tomar ese valor por defecto.

#### Scenario: Preferencias vacías
- **WHEN** se resuelve un tema sin preferencias para una cafetería
- **THEN** el tema usa la paleta `venddy`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`
- **AND** no informa ajustes

#### Scenario: Restaurante sin preferencias
- **WHEN** se resuelve un tema sin preferencias para un restaurante
- **THEN** el tema usa la paleta `venddy`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`

#### Scenario: Elección parcial del negocio
- **GIVEN** una cafetería que solo eligió la paleta `oceano`
- **WHEN** se resuelve su tema
- **THEN** el tema usa la paleta `oceano`, la tipografía `editorial`, la forma `redondeada` y el fondo `liso`

### Requirement: Paletas predefinidas
El sistema SHALL ofrecer las paletas `venddy`, `terracota`, `bosque`, `ciruela`, `oceano` y `carbon`, y cada una MUST cumplir el contraste garantizado sin necesitar ajustes.

#### Scenario: Catálogo de paletas
- **WHEN** se consulta `GET /api/v1/temas/paletas`
- **THEN** la API responde 200 con las seis paletas, cada una con su tema resuelto

#### Scenario: Paletas sin ajustes
- **WHEN** se resuelve cada paleta predefinida
- **THEN** ninguna informa ajustes

### Requirement: Colores propios del negocio
El negocio SHALL poder reemplazar el fondo, la marca y el acento de una paleta con colores hexadecimales de seis dígitos; la API MUST rechazar cualquier otro formato.

#### Scenario: Color propio aplicado
- **GIVEN** la paleta `bosque` con marca `#7A1F5C`
- **WHEN** se resuelve el tema
- **THEN** la marca de relleno es `#7A1F5C` y el fondo y el acento son los de `bosque`

#### Scenario: Color con formato inválido
- **WHEN** se envía a la vista previa una marca `rojo`
- **THEN** la API responde 400 con el problema `solicitud-invalida` y nombra el campo de la marca

### Requirement: Contraste garantizado
Para cualquier combinación, el tema resuelto MUST cumplir los mínimos en los colores finales: tinta 7:1, tinta suave y marca de texto 4.5:1, y acento 3:1 sobre el fondo y la superficie donde se pinten. El texto sobre la marca y el acento MUST alcanzar 4.5:1 (WCAG 2.2).

#### Scenario: Amarillo sobre crema
- **GIVEN** fondo `#FFF8E7` y marca `#F5C518`
- **WHEN** se resuelve el tema
- **THEN** la marca de relleno conserva `#F5C518` con texto oscuro encima
- **AND** la marca de texto se oscurece hasta alcanzar al menos 4.5:1 sobre el fondo

#### Scenario: Fondo oscuro
- **GIVEN** fondo `#16161A`
- **WHEN** se resuelve el tema
- **THEN** la tinta es clara y alcanza al menos 7:1 sobre el fondo

#### Scenario: Fondo de tono medio
- **GIVEN** fondo `#808080`
- **WHEN** se resuelve el tema
- **THEN** el fondo se aclara u oscurece hasta que la tinta alcance 7:1
- **AND** el ajuste del fondo se informa

#### Scenario: Combinaciones al azar
- **GIVEN** 500 combinaciones aleatorias de fondo, marca y acento
- **AND** casos de borde con marca o acento gris medio, incluido `#777777`
- **WHEN** se resuelve cada tema
- **THEN** todos los casos cumplen los contrastes mínimos exigidos

### Requirement: Ajustes informados
Cuando el sistema cambia un color elegido para cumplir el contraste, SHALL informar el color afectado, su valor original, su valor final y el motivo.

#### Scenario: Ajuste reportado
- **GIVEN** fondo `#FFF8E7` y marca `#F5C518`
- **WHEN** se resuelve el tema
- **THEN** se informa un ajuste de `marcaTexto` desde `#F5C518` hasta un color con al menos 4.5:1, con su motivo

### Requirement: Opciones de estilo
El tema SHALL admitir tipografía `editorial`, `moderna`, `clasica` o `redonda`; forma de foto `arco`, `redondeada` o `recta`; y estilo de fondo `liso`, `papel` o `foto`. La API MUST rechazar un valor fuera de esos catálogos.

#### Scenario: Estilo elegido
- **GIVEN** tipografía `redonda`, forma `recta` y fondo `liso`
- **WHEN** se resuelve el tema
- **THEN** el tema conserva las tres opciones y usa las familias tipográficas de `redonda`

#### Scenario: Opción desconocida
- **WHEN** se envía a la vista previa la tipografía `gotica`
- **THEN** la API responde 400 con el problema `solicitud-invalida`

### Requirement: Fondo con foto legible
Con estilo de fondo `foto`, el tema SHALL incluir un velo del color de fondo cuya opacidad MUST mantener los mínimos de contraste de los roles pintados directamente sobre la foto, incluso si es completamente negra, blanca o de un tono intermedio.

#### Scenario: Velo sobre una foto
- **GIVEN** el estilo de fondo `foto` en cada paleta predefinida
- **WHEN** se resuelve el tema
- **THEN** los roles pintados sobre la foto conservan sus mínimos al mezclar el fondo con negro, blanco y un tono intermedio según el velo

### Requirement: Vista previa sin guardar
`POST /api/v1/temas/vista-previa` SHALL devolver el tema resuelto y sus ajustes sin guardar ni modificar datos.

#### Scenario: Vista previa de un tema propio
- **WHEN** se envía a la vista previa la paleta `terracota` con acento `#2563EB`
- **THEN** la API responde 200 con el tema resuelto y sus ajustes, conforme al contrato

### Requirement: Tema guardado por negocio
La carta de un negocio SHALL incluir el tema resuelto desde las preferencias que el negocio guardó, con las mismas garantías de contraste. Un negocio sin preferencias guardadas MUST recibir el tema por defecto de su tipo de negocio.

#### Scenario: Tema guardado en la carta
- **GIVEN** un negocio con la paleta `carbon`, la tipografía `moderna` y la forma de foto `redondeada` guardadas
- **WHEN** se consulta su carta
- **THEN** el tema de la carta es el que resulta de esas preferencias

#### Scenario: Negocio sin tema guardado
- **GIVEN** un negocio sin preferencias de tema guardadas
- **WHEN** se consulta su carta
- **THEN** la carta trae el tema por defecto de su tipo de negocio

### Requirement: Tema guardado por el administrador
`PUT /api/v1/negocios/{subdominio}/catalogo/tema` SHALL guardar las preferencias del negocio con las mismas validaciones de la vista previa y responder 200 con el tema resuelto y sus ajustes. La siguiente consulta de la carta MUST traer ese tema. El estilo de fondo `foto` sin una foto de fondo guardada MUST responder 422 con `foto-de-fondo-requerida`, y quitar la foto de fondo con `DELETE .../catalogo/tema/foto-de-fondo` MUST devolver el fondo a `liso`.

#### Scenario: Tema guardado desde la administración
- **GIVEN** Café Alameda con la paleta `carbon`
- **WHEN** Ana guarda la paleta `bosque` con la tipografía `clasica`
- **THEN** la API responde 200 y la siguiente consulta de la carta trae ese tema

#### Scenario: Fondo con foto sin foto guardada
- **GIVEN** Café Alameda sin foto de fondo
- **WHEN** Ana guarda el estilo de fondo `foto`
- **THEN** la API responde 422 con `foto-de-fondo-requerida` y el tema no cambia

### Requirement: Plato de portada
El administrador SHALL elegir el plato de portada de la carta con `PUT /catalogo/tema/portada`, o quitarlo enviando `null`. El plato MUST tener foto; si no la tiene, la API responde 422 `portada-sin-foto`. La carta pública SHALL incluir `platoDePortada`.

#### Scenario: Plato de portada elegido
- **WHEN** la administradora elige un plato con foto
- **THEN** la carta pública lo indica como portada; un plato sin foto responde `portada-sin-foto` y `null` lo quita
