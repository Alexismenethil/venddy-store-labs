# carta-web Specification

## Purpose

Mostrar al comensal, en el subdominio del negocio y sin instalar nada, la carta vigente con su identidad, navegable con el dedo, el teclado o un lector de pantalla y rápida con datos móviles.

## Requirements

### Requirement: Carta en el subdominio del negocio
La web SHALL mostrar en `<subdominio>.<dominio raíz>` la carta del negocio que tiene ese subdominio, con su tema y su nombre como título principal. Si la API no reconoce el negocio, la web MUST mostrar «Carta no encontrada» y pedir a los buscadores que no indexen la página. Los subdominios reservados de la plataforma MUST NOT tratarse como negocios.

#### Scenario: Carta en su subdominio
- **GIVEN** el negocio de demostración `dulce-portal`
- **WHEN** se abre `http://dulce-portal.localhost:3000`
- **THEN** la página muestra la carta de Dulce Portal con su nombre como título principal y su tema aplicado

#### Scenario: Carta no encontrada
- **WHEN** se abre `http://no-registrado.localhost:3000`
- **THEN** la web muestra «Carta no encontrada» y la página lleva `noindex` para los buscadores

#### Scenario: Subdominio reservado
- **WHEN** se abre `http://www.localhost:3000`
- **THEN** la web muestra la portada de la plataforma y no solicita ninguna carta

### Requirement: Portada de la carta
La carta SHALL abrir con una portada: el nombre del negocio como título principal, la foto del primer plato que tenga una, con su sección y su nombre, y «Ver la carta», que lleva a las secciones. La foto de la portada MUST tener texto alternativo vacío.

#### Scenario: Portada de la carta
- **GIVEN** una carta cuyo primer producto no tiene foto
- **WHEN** se abre la carta
- **THEN** la portada muestra el nombre del negocio, la foto del primer plato con foto, con su sección y su nombre, y «Ver la carta», que lleva a la carta

### Requirement: Navegación por secciones
La carta SHALL ofrecer una navegación fija con un enlace a cada sección, en su orden. El enlace de la sección visible MUST quedar marcado como actual.

#### Scenario: Enlace a cada sección
- **GIVEN** la carta de un negocio con las secciones «Crepes dulces», «Helados», «Salados» y «Bebidas»
- **WHEN** se renderiza la navegación
- **THEN** hay un enlace por sección, en ese orden, que lleva a su sección

#### Scenario: Sección actual marcada
- **GIVEN** la carta abierta en el teléfono
- **WHEN** el comensal se desplaza hasta la sección «Bebidas»
- **THEN** el enlace de «Bebidas» queda marcado como actual

### Requirement: Hoja de producto
Al elegir un producto, la carta SHALL abrir una hoja modal con su foto, descripción, tamaños con precio y sabores máximos, sabores y toppings con «Incluido» o su precio. La hoja SHALL permitir elegir tamaño, sabores, toppings extra, cantidad de 1 a 20 y un mensaje de hasta 140 caracteres, y mostrar el total. Si el tamaño admite sabores, «Agregar al pedido» MUST esperar al menos uno y no admitir más que su máximo. Un producto agotado MUST NOT agregarse.

#### Scenario: Hoja con variantes
- **GIVEN** una copa con tres tamaños, cinco sabores, un topping incluido y otro de 200 céntimos
- **WHEN** se elige la copa
- **THEN** la hoja muestra los tres tamaños con su precio y cantidad de sabores, los cinco sabores, «Incluido» en el primer topping y `S/ 2.00` en el segundo

#### Scenario: Total de la hoja
- **GIVEN** la Copa Oreo con el tamaño «2 sabores» de 1300 céntimos y el fudge de 200
- **WHEN** se eligen ese tamaño, dos sabores, el fudge y la cantidad 2
- **THEN** la hoja muestra el total `S/ 30.00`

#### Scenario: Sabores requeridos
- **GIVEN** la hoja de la Copa Oreo con el tamaño «2 sabores»
- **WHEN** no hay sabores elegidos, y luego se eligen dos
- **THEN** «Agregar al pedido» está deshabilitado sin sabores, y con dos se habilita y el tercer sabor ya no se puede marcar

### Requirement: Hoja sin datos repetidos
Con un solo tamaño, la hoja de producto MUST NOT mostrar el selector de tamaños, porque el total ya da el precio. Solo un producto agotado SHALL llevar etiqueta: «Agotado».

#### Scenario: Un solo tamaño sin selector
- **GIVEN** el Red velvet con un único tamaño, «Tajada», de 1200 céntimos
- **WHEN** se abre su hoja
- **THEN** la hoja no muestra «Tamaños», «Tajada» ni la etiqueta «Disponible»

### Requirement: Hoja enlazable y accesible
La hoja SHALL reflejarse en la URL. Escape, el botón de cerrar y atrás del navegador MUST cerrarla y devolver el foco a la tarjeta que la abrió. Abrir la URL de un producto MUST mostrar su hoja abierta.

#### Scenario: Cerrar la hoja con Escape
- **GIVEN** la hoja abierta desde la tarjeta de un producto
- **WHEN** se pulsa Escape
- **THEN** la hoja se cierra y el foco vuelve a esa tarjeta

#### Scenario: Atrás cierra la hoja
- **GIVEN** la hoja abierta desde la carta
- **WHEN** se usa atrás del navegador
- **THEN** la hoja se cierra y la carta sigue en el mismo lugar

#### Scenario: Hoja desde un enlace
- **WHEN** se abre la carta con `?producto=` y el identificador de un producto
- **THEN** la hoja de ese producto aparece abierta

### Requirement: Carta sin conexión con la API
Si la API no responde, la página SHALL mostrar «Despertando la carta…» sin detalles técnicos, consultar `GET /salud/en-vivo` hasta 90 s y recargar la carta una sola vez cuando la API responda, sin que el comensal pulse nada. Si la API no responde en ese plazo o la carta sigue sin cargar, la página MUST explicar que la carta no pudo cargarse y ofrecer reintentar. Mientras la carta carga, la página muestra un esqueleto con la composición de la carta.

#### Scenario: API sin respuesta
- **GIVEN** la API detenida
- **WHEN** se abre la carta de un negocio
- **THEN** la página muestra «Despertando la carta…», sin el aviso de error ni detalles técnicos

#### Scenario: API que despierta
- **GIVEN** la carta abierta con la API detenida
- **WHEN** la API vuelve a responder `GET /salud/en-vivo` antes de 90 s
- **THEN** la página recarga la carta una sola vez, sin que el comensal pulse nada

#### Scenario: API que no despierta
- **GIVEN** la carta abierta con la API detenida
- **WHEN** pasan 90 s sin respuesta de la API
- **THEN** la página explica que la carta no pudo cargarse y ofrece reintentar, sin mostrar detalles técnicos

### Requirement: Carta rápida y accesible
En Lighthouse móvil sobre la compilación de producción, la carta MUST tener un LCP de 2,5 s o menos y una accesibilidad de 90 o más, con umbrales versionados en el repositorio.

#### Scenario: Umbrales de Lighthouse
- **WHEN** se revisa la configuración de Lighthouse de la carta
- **THEN** exige en móvil un LCP de 2500 ms o menos y una accesibilidad de 0,9 o más

### Requirement: Buscador de la carta
La carta SHALL ofrecer un botón flotante «Buscar en la carta» que abre una hoja con un buscador. El buscador SHALL filtrar los productos de todas las secciones por nombre o descripción, sin distinguir tildes ni mayúsculas, y anunciar cuántos encontró; sin texto, la hoja ofrece las secciones. Sin coincidencias, MUST decirlo y ofrecer volver a la carta completa. Pulsar Escape MUST borrar la búsqueda y, con el campo vacío, cerrar la hoja.

#### Scenario: Buscar en la carta
- **GIVEN** la carta de `dulce-portal` en pantalla
- **WHEN** el comensal toca «Buscar en la carta» y escribe «fresa»
- **THEN** la hoja muestra solo los productos con «fresa» en el nombre o la descripción y anuncia cuántos son

#### Scenario: Búsqueda sin resultados en la carta
- **GIVEN** la carta de `dulce-portal` en pantalla
- **WHEN** el comensal toca «Buscar en la carta» y escribe «pizza»
- **THEN** la hoja dice que no encontró «pizza» y ofrece ver la carta completa

### Requirement: Portada con el plato elegido
La portada de la carta SHALL mostrar el plato que eligió el negocio si sigue con foto. Si no eligió ninguno o el elegido ya no tiene foto, muestra el primer plato con foto.

#### Scenario: Portada con el plato elegido
- **GIVEN** una carta cuyo plato de portada es el Capuchino de Cafés
- **WHEN** se abre la carta
- **THEN** la portada muestra el Capuchino con su sección, no el primer plato con foto
