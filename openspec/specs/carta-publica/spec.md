# carta-publica Specification

## Purpose

Entregar al comensal, sin registro, la carta vigente de un negocio: lo que ofrece, cuánto cuesta y qué está disponible, rápido incluso en la hora pico.

## Requirements

### Requirement: Carta del negocio
La carta SHALL incluir el nombre y el subdominio del negocio y sus secciones visibles en el orden definido. Cada sección trae sus productos visibles, también en orden, con nombre, descripción, foto o su ausencia, disponibilidad y tamaños con precio en céntimos.

#### Scenario: Secciones y productos en orden
- **GIVEN** un negocio con las secciones «Dulces» y «Bebidas» en ese orden, cada una con dos productos ordenados
- **WHEN** se consulta su carta
- **THEN** las secciones y sus productos llegan en ese orden, con sus precios en céntimos

### Requirement: Variantes del producto
Cada producto SHALL listar sus tamaños con precio y cantidad máxima de sabores, sus sabores y sus toppings con precio y la marca de incluido, cada uno con su disponibilidad. El precio «desde» MUST ser el menor precio entre los tamaños disponibles o nulo cuando no quede ninguno.

#### Scenario: Precio desde un tamaño disponible
- **GIVEN** un producto con tamaños de 600, 1100 y 1500 céntimos, y el de 600 no disponible
- **WHEN** se consulta la carta
- **THEN** el producto anuncia un precio desde 1100 céntimos

#### Scenario: Sabores y toppings del producto
- **GIVEN** una copa con tamaños de uno, dos y tres sabores, los sabores fresa y lúcuma, el topping crema incluido y el topping chocolate de 200 céntimos
- **WHEN** se consulta la carta
- **THEN** la copa trae esos tamaños con su cantidad máxima de sabores, ambos sabores y ambos toppings con su precio y su marca de incluido

### Requirement: Disponibilidad visible
Un producto no disponible, o sin ningún tamaño disponible, SHALL aparecer en la carta marcado como no disponible. Las secciones y los productos ocultos, y las secciones sin productos visibles, MUST NOT aparecer.

#### Scenario: Producto agotado en la carta
- **GIVEN** un producto visible sin tamaños disponibles
- **WHEN** se consulta la carta
- **THEN** el producto aparece marcado como no disponible y su precio «desde» es nulo

#### Scenario: Contenido oculto fuera de la carta
- **GIVEN** una sección oculta, un producto oculto y una sección cuyos productos están todos ocultos
- **WHEN** se consulta la carta
- **THEN** ninguno de ellos aparece

### Requirement: Caché de la carta
La API SHALL verificar que el negocio esté activo en cada solicitud. Con caché activa, MUST guardar el catálogo por negocio hasta 20 s y compartir la lectura en solicitudes simultáneas. Al vencer o invalidar la entrada, la siguiente consulta relee el catálogo en PostgreSQL. Una lectura invalidada MUST NOT repoblar la caché. La API SHALL admitir revalidación con ETag.

#### Scenario: Consulta repetida desde la caché
- **GIVEN** la carta de un negocio consultada hace 5 s
- **WHEN** se consulta de nuevo
- **THEN** se comprueba que el negocio sigue activo y se reutiliza el catálogo sin releer sus datos

#### Scenario: Cambio visible en 20 segundos
- **GIVEN** la carta en caché y un precio cambiado después en la base de datos
- **WHEN** pasan 20 s y se consulta de nuevo
- **THEN** la carta muestra el precio nuevo

#### Scenario: Invalidación por negocio
- **GIVEN** una lectura pendiente del primer negocio y una carta en caché del segundo
- **WHEN** se invalida la del primero
- **THEN** la siguiente consulta del primero relee su catálogo y la del segundo lo reutiliza
- **AND** si termina la lectura anterior del primero, no reemplaza la entrada vigente

#### Scenario: Consultas simultáneas sin caché
- **GIVEN** 50 consultas simultáneas de la misma carta sin caché
- **WHEN** se responden
- **THEN** el catálogo se lee una sola vez

#### Scenario: Carta revalidada con ETag
- **GIVEN** una carta publicada con `ETag` y `Cache-Control: no-cache`
- **WHEN** se consulta la misma carta con ese `If-None-Match` y su contenido sigue vigente
- **THEN** la API responde 304 sin cuerpo

### Requirement: Carta bajo carga
Con la caché activa, 32 consultas por segundo y la API limitada a 0,5 CPU y 512 MB, la carta MUST responder con p95 de 500 ms o menos y menos de 1 % de errores, medidos con un guion de carga versionado en el repositorio. La ejecución sin caché sirve para medir la diferencia en el mismo entorno.

#### Scenario: Umbrales de la prueba de carga
- **WHEN** se revisa el guion de carga de la carta
- **THEN** declara 32 consultas por segundo, un p95 de 500 ms o menos, menos de 1 % de errores y cero iteraciones descartadas

### Requirement: Disponibilidad según el stock
La carta SHALL marcar no disponible un producto cuyo stock controlado está en cero o que incluye un topping controlado en cero, y no disponible, dentro de cada producto, un topping adicional controlado en cero. Un artículo sin control MUST NOT depender del stock. Esta marca sigue la caché de la carta: un pedido que agota un artículo se refleja al vencer la entrada, y PostgreSQL confirma el stock al registrar cada pedido.

#### Scenario: Producto sin stock en la carta
- **GIVEN** la Torta de chocolate con stock controlado en cero
- **WHEN** se consulta la carta de Dulce Portal
- **THEN** la torta aparece no disponible

#### Scenario: Topping incluido sin stock
- **GIVEN** un producto que incluye las Fresas frescas, controladas en cero
- **WHEN** se consulta la carta
- **THEN** ese producto aparece no disponible

#### Scenario: Topping adicional sin stock
- **GIVEN** las Fresas frescas controladas en cero y ofrecidas con precio en la Copa Oreo
- **WHEN** se consulta la carta
- **THEN** la Copa Oreo sigue disponible y su topping Fresas frescas aparece no disponible
