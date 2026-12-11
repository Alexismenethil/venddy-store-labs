# catalogo-web Specification

## Purpose

Dar al administrador una vista Carta en la web para mantener su catálogo, sus fotos y la apariencia de la carta, con la calidad visual de la carta pública.

## Requirements

### Requirement: Carta del administrador
La vista Carta SHALL listar las secciones y sus productos en su orden, con miniatura, precio «desde», las marcas Oculto y No disponible y el stock controlado. MUST permitir ocultar o marcar no disponible un producto con un solo toque, mover secciones y productos con botones de subir y bajar, y crear secciones, mostrando el problema que devuelva la API.

#### Scenario: Producto agotado desde la web
- **GIVEN** Ana en la vista Carta de Café Alameda con un producto creado para la prueba
- **WHEN** lo marca no disponible y abre la carta pública
- **THEN** la carta muestra ese producto no disponible

#### Scenario: Sección movida desde la web
- **GIVEN** las secciones de Dulce Portal en la vista Carta
- **WHEN** Ana sube Bebidas un lugar
- **THEN** la web envía el orden completo nuevo y muestra Bebidas en su lugar

### Requirement: Editor de producto
El editor SHALL abrirse en una hoja con foto, nombre, descripción con contador, sección, tamaños con precio en soles, sabores, toppings con «Incluido» o precio y el control de stock. MUST validar antes de enviar, guardar la versión que abrió y, ante 409 con `producto-cambiado`, avisar sin perder lo escrito y ofrecer recargar.

#### Scenario: Producto nuevo desde la web
- **GIVEN** el editor de un producto nuevo en Bebidas
- **WHEN** Ana escribe «Limonada», un tamaño Vaso a S/ 8.00 y guarda
- **THEN** la web envía el precio en céntimos y muestra la Limonada al final de Bebidas

#### Scenario: Producto cambiado en otra pantalla
- **GIVEN** el editor del Crepe de fresa abierto en la versión 3
- **WHEN** la API responde 409 con `producto-cambiado` al guardar
- **THEN** la web avisa que el producto cambió, conserva lo escrito y ofrece recargarlo

#### Scenario: Stock activado desde el editor
- **GIVEN** el editor del Crepe de fresa sin stock controlado
- **WHEN** Ana activa «Controlar stock» con 15 unidades y guarda
- **THEN** la web activa el control con 15 y el producto muestra su stock en la lista

### Requirement: Foto recortada en el navegador
El editor SHALL abrir la cámara o la galería, mostrar el encuadre de la carta (4:5 en productos y 1:1 en sabores) con zoom y arrastre, y subir solo el recorte en WebP, o en JPEG si el navegador no genera WebP, de 1200 × 1500 px en productos y 480 × 480 px en sabores, con el progreso y el error de la API a la vista.

#### Scenario: Foto recortada antes de subir
- **GIVEN** Ana elige una foto de 4000 × 3000 px para el Capuchino
- **WHEN** ajusta el encuadre y lo confirma
- **THEN** la web sube una imagen de 1200 × 1500 px y muestra la foto nueva en el editor

### Requirement: Sabores, toppings y apariencia en la web
La vista Carta SHALL administrar los sabores y toppings del negocio, y la vista Diseño, en el grupo Negocio del panel, la apariencia de la carta con el personalizador y su vista previa en vivo. El tema MUST guardarse solo al confirmar.

#### Scenario: Apariencia guardada desde la web
- **GIVEN** Ana en Diseño con la paleta `carbon`
- **WHEN** elige `bosque`, revisa la vista previa y guarda
- **THEN** la web envía las preferencias y muestra el tema guardado

### Requirement: Foto de portada en Diseño
Diseño SHALL mostrar «Foto de portada» con «Automática» y los platos visibles con foto. Elegir uno lo guarda al instante y lo marca. Sin platos con foto, explica que primero hay que subir una en Carta.

#### Scenario: Portada elegida desde Diseño
- **WHEN** el administrador elige «Pie de limón» en «Foto de portada»
- **THEN** la web guarda ese plato, lo marca y avisa «Portada guardada.»
