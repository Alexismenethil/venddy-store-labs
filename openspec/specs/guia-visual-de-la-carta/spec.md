# guia-visual-de-la-carta Specification

## Purpose

Dar a la carta de todos los negocios una misma composición editorial, legible en el teléfono y accesible, que adopta la identidad de cada negocio solo a través de su tema.

## Requirements

### Requirement: Tema aplicado por variables
Los componentes de la carta SHALL tomar colores, tipografías, forma de foto y fondo únicamente del tema del negocio, aplicado como variables CSS en su contenedor.

#### Scenario: Mismo componente con dos temas
- **GIVEN** la misma tarjeta de producto dentro de los temas `venddy` y `carbon`
- **WHEN** se renderiza
- **THEN** cada contenedor declara las variables de su tema y la tarjeta no fija colores propios

### Requirement: Rejilla de la sección
Cada sección SHALL mostrar dos productos por fila en pantallas angostas y tres desde 1024 px, con su primer producto a fila completa y con descripción.

#### Scenario: Primer producto destacado
- **GIVEN** una sección con cuatro productos
- **WHEN** se renderiza
- **THEN** solo el primero ocupa la fila completa y muestra su descripción

#### Scenario: Columnas según el ancho
- **WHEN** se renderiza una sección
- **THEN** la rejilla declara dos columnas por defecto y tres desde 1024 px

### Requirement: Tarjeta de producto
Cada tarjeta SHALL mostrar la foto con la forma del tema y el nombre con la tipografía display. Si el producto está disponible, muestra el precio en soles con dos decimales y antepone «Desde» al menor precio cuando hay varios tamaños disponibles. Si el producto está agotado o no tiene tamaños disponibles, MUST mostrar «Agotado» y omitir el precio.

#### Scenario: Precio en soles
- **GIVEN** un producto con un solo tamaño disponible de 1250 céntimos
- **WHEN** se renderiza su tarjeta
- **THEN** el precio dice `S/ 12.50`

#### Scenario: Forma de foto del tema
- **GIVEN** las formas `arco`, `redondeada` y `recta`
- **WHEN** se renderiza la foto de un producto con cada una
- **THEN** la foto aplica la forma correspondiente

#### Scenario: Precio desde varios tamaños
- **GIVEN** un producto con tamaños disponibles de 900 y 1300 céntimos
- **WHEN** se renderiza su tarjeta
- **THEN** el precio dice `Desde S/ 9.00`

#### Scenario: Tarjeta sin tamaños disponibles
- **GIVEN** un producto sin tamaños disponibles
- **WHEN** se renderiza su tarjeta
- **THEN** la tarjeta muestra «Agotado» y ningún precio

#### Scenario: Producto agotado con tamaños disponibles
- **GIVEN** un producto marcado como no disponible por la API que conserva tamaños disponibles
- **WHEN** se renderiza su tarjeta
- **THEN** la tarjeta muestra «Agotado» y ningún precio

### Requirement: Producto sin foto
Un producto sin foto SHALL mostrar un respaldo con la inicial de su nombre sobre un tono de la marca, y MUST NOT mostrar una imagen rota.

#### Scenario: Respaldo con inicial
- **GIVEN** un producto llamado `Ají de gallina` sin foto
- **WHEN** se renderiza su tarjeta
- **THEN** muestra la inicial `A` y ninguna imagen

### Requirement: Producto agotado
Un producto no disponible SHALL verse atenuado con la etiqueta «Agotado» y anunciarse así a los lectores de pantalla. La atenuación MUST conservar los contrastes exigidos para el texto y los controles.

#### Scenario: Agotado visible
- **GIVEN** un producto no disponible
- **WHEN** se renderiza su tarjeta
- **THEN** muestra «Agotado» y su nombre accesible lo indica

### Requirement: Accesibilidad básica
Los controles de la carta SHALL tener foco visible y un área táctil de al menos 44 × 44 px, y las animaciones MUST desactivarse cuando el usuario prefiere movimiento reducido.

#### Scenario: Área táctil mínima
- **WHEN** se renderiza una pestaña de sección
- **THEN** declara un área mínima de 44 × 44 px y un anillo de foco con el color de foco del tema

#### Scenario: Movimiento reducido
- **WHEN** se revisan los estilos globales de la carta
- **THEN** una regla para `prefers-reduced-motion: reduce` anula animaciones y transiciones

### Requirement: Guía visual navegable
La página `/guia-visual` SHALL mostrar cada paleta predefinida aplicada a los componentes de la carta y un personalizador que previsualiza colores propios con los ajustes del sistema.

#### Scenario: Paletas en la guía
- **GIVEN** las seis paletas que entrega la API
- **WHEN** se renderiza la guía
- **THEN** cada paleta aparece con su nombre, sus colores y una sección de carta de ejemplo

#### Scenario: Personalizador con ajustes
- **GIVEN** el personalizador con marca `#F5C518` sobre fondo `#FFF8E7`
- **WHEN** se pide la vista previa
- **THEN** la muestra adopta el tema devuelto y lista el ajuste de la marca de texto
