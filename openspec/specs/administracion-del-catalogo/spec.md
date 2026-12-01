# administracion-del-catalogo Specification

## Purpose

Permitir que el administrador de cada negocio mantenga su catálogo (secciones, productos, variantes, sabores, toppings y disponibilidad) y que la carta muestre cada cambio en cuanto se confirma.

## Requirements

### Requirement: Catálogo para administrar
`GET /api/v1/negocios/{subdominio}/catalogo` SHALL responder 200 con todas las secciones y productos del negocio en su orden, incluidos los ocultos y los no disponibles, con sus tamaños, sabores, toppings, foto, versión y stock controlado, junto con los sabores y toppings del negocio. Toda ruta de `/catalogo` MUST exigir `configurar-catalogo-y-personal`.

#### Scenario: Catálogo con lo oculto
- **GIVEN** Dulce Portal con una sección oculta y la Torta de chocolate con 12 unidades controladas
- **WHEN** Ana consulta el catálogo
- **THEN** la API responde 200 con la sección oculta y con la torta y su stock de 12

#### Scenario: Catálogo sin permiso
- **GIVEN** Luis con rol `caja`
- **WHEN** consulta el catálogo de Dulce Portal
- **THEN** la API responde 403 con `permiso-denegado`

### Requirement: Secciones del catálogo
`POST /api/v1/negocios/{subdominio}/catalogo/secciones` SHALL crear una sección al final del orden y responder 201, y `PATCH .../catalogo/secciones/{id}` SHALL cambiar su nombre o su visibilidad. Eliminar una sección con productos MUST responder 409 con `seccion-con-productos`.

#### Scenario: Sección nueva al final
- **GIVEN** Dulce Portal con cuatro secciones
- **WHEN** Ana crea la sección «Promociones»
- **THEN** la API responde 201 y la sección queda quinta en el orden

#### Scenario: Sección con productos sin eliminar
- **GIVEN** la sección Helados con productos
- **WHEN** Ana intenta eliminarla
- **THEN** la API responde 409 con `seccion-con-productos` y la sección sigue en el catálogo

### Requirement: Orden completo
`PUT /api/v1/negocios/{subdominio}/catalogo/secciones/orden` y `PUT .../catalogo/secciones/{id}/productos/orden` SHALL recibir todas las secciones del negocio, o todos los productos de la sección, en su orden nuevo. Un orden que omite, repite o agrega elementos MUST responder 422 con `orden-no-valido` sin cambios.

#### Scenario: Secciones reordenadas
- **GIVEN** las secciones Crepes dulces, Helados, Salados y Bebidas
- **WHEN** Ana envía Bebidas, Crepes dulces, Helados y Salados
- **THEN** la API responde 200 y la carta muestra las secciones en ese orden

#### Scenario: Orden incompleto
- **GIVEN** las cuatro secciones de Dulce Portal
- **WHEN** Ana envía un orden con solo tres de ellas
- **THEN** la API responde 422 con `orden-no-valido` y el orden no cambia

### Requirement: Productos con sus variantes
`POST /api/v1/negocios/{subdominio}/catalogo/productos` SHALL crear un producto al final de su sección y responder 201, y `PUT .../catalogo/productos/{id}` SHALL reemplazar su nombre, descripción, sección, tamaños, sabores y toppings. Un producto MUST tener de 1 a 8 tamaños con nombres distintos y precios de S/ 0.00 a S/ 9 999.99, o la API responde 422 con `tamanos-no-validos`.

#### Scenario: Producto nuevo con tamaños
- **GIVEN** la sección Bebidas de Dulce Portal
- **WHEN** Ana crea «Limonada» con Vaso a S/ 8.00 y Jarra a S/ 20.00
- **THEN** la API responde 201 y la carta muestra la Limonada al final de Bebidas, desde S/ 8.00

#### Scenario: Producto sin tamaños
- **GIVEN** un producto nuevo en Bebidas
- **WHEN** Ana lo envía sin tamaños
- **THEN** la API responde 422 con `tamanos-no-validos` y no crea nada

### Requirement: Sabores exigidos por el tamaño
Si algún tamaño de un producto admite sabores, el producto MUST tener al menos un sabor asignado, o la API SHALL responder 422 con `sabores-requeridos` sin cambios.

#### Scenario: Copa sin sabores asignados
- **GIVEN** la Copa Oreo, cuyos tamaños admiten de uno a tres sabores
- **WHEN** Ana la guarda sin sabores
- **THEN** la API responde 422 con `sabores-requeridos` y la copa no cambia

### Requirement: Tamaños con id estable
Al editar un producto, un tamaño que llega con su id SHALL conservarlo, uno sin id MUST recibir uno nuevo y uno omitido MUST eliminarse, para que los carritos abiertos con un tamaño vigente sigan sirviendo.

#### Scenario: Tamaños conservados al editar
- **GIVEN** el Crepe de fresa con los tamaños Simple y Doble
- **WHEN** Ana sube Doble a S/ 26.00 y agrega «Triple»
- **THEN** Simple y Doble conservan su id, Triple recibe uno nuevo y un pedido con el id de Simple se acepta

### Requirement: Edición sin pisar otra
Cada producto SHALL tener una versión que aumenta con cada `PUT`. El `PUT` MUST incluir la versión que el administrador abrió y responder 409 con `producto-cambiado`, sin cambios, si ya no es la vigente. La foto y la disponibilidad tienen sus propias rutas y no cambian la versión.

#### Scenario: Edición con datos viejos
- **GIVEN** el Crepe de fresa en la versión 3, abierto por Ana en dos dispositivos
- **WHEN** guarda un precio desde el primero y después una descripción desde el segundo
- **THEN** el segundo recibe 409 con `producto-cambiado` y el precio guardado se conserva

### Requirement: Disponibilidad al instante
`PATCH /api/v1/negocios/{subdominio}/catalogo/productos/{id}` con `visible` o `disponible` SHALL responder 200. Cada cambio confirmado del catálogo, sus fotos o su tema MUST invalidar la caché de la carta de su negocio después de confirmar, de modo que la siguiente consulta lo muestre.

#### Scenario: Producto agotado desde la administración
- **GIVEN** la carta de Dulce Portal en caché con el Crepe de fresa disponible
- **WHEN** Ana lo marca no disponible y se consulta la carta enseguida
- **THEN** la carta lo muestra no disponible sin esperar a que venza la caché

### Requirement: Sabores y toppings del negocio
`POST /api/v1/negocios/{subdominio}/catalogo/sabores` y `POST .../catalogo/toppings` SHALL crear la opción al final y responder 201. `PATCH` SHALL cambiar su nombre, su disponibilidad y, en un topping, su precio. Eliminar una opción asignada a un producto o con stock controlado MUST responder 409 con `opcion-en-uso`.

#### Scenario: Topping nuevo con precio
- **GIVEN** los toppings de Dulce Portal
- **WHEN** Ana crea «Manjar blanco» a S/ 2.00 y lo asigna a la Copa Oreo
- **THEN** la carta muestra el topping en la Copa Oreo a S/ 2.00

#### Scenario: Opción en uso sin eliminar
- **GIVEN** el sabor Lúcuma asignado a la Copa Oreo
- **WHEN** Ana intenta eliminarlo
- **THEN** la API responde 409 con `opcion-en-uso` y el sabor sigue en el catálogo

### Requirement: Eliminación sin perder historia
`DELETE /api/v1/negocios/{subdominio}/catalogo/productos/{id}` SHALL eliminar un producto que nunca tuvo stock controlado y responder 204; los pedidos anteriores conservan su nombre, precio y foto. Un producto con existencia MUST responder 409 con `producto-con-movimientos` y seguir en el catálogo, para ocultarlo en su lugar.

#### Scenario: Producto eliminado sin stock
- **GIVEN** la Chapla con chancho sin stock controlado y un pedido que la incluye
- **WHEN** Ana la elimina
- **THEN** la API responde 204, la carta ya no la muestra y el pedido conserva su línea

#### Scenario: Producto con stock sin eliminar
- **GIVEN** la Torta de chocolate con stock controlado
- **WHEN** Ana intenta eliminarla
- **THEN** la API responde 409 con `producto-con-movimientos` y la torta sigue en el catálogo

### Requirement: Catálogo de cada negocio
Las rutas del catálogo SHALL operar solo sobre el negocio del subdominio y de la sesión. Un id de otro negocio MUST responder 404 con `seccion-no-encontrada`, `producto-no-encontrado` u `opcion-no-encontrada`, sin cambiar nada.

#### Scenario: Producto de otro negocio
- **GIVEN** Ana de Dulce Portal y el id del Capuchino de Café Alameda
- **WHEN** intenta cambiar su precio desde Dulce Portal
- **THEN** la API responde 404 con `producto-no-encontrado` y el Capuchino no cambia
