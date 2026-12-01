# fotos-del-catalogo Specification

## Purpose

Guardar las fotos del catálogo listas para la carta: verificadas, normalizadas, sin metadatos y fuera de PostgreSQL, que conserva solo su dirección.

## Requirements

### Requirement: Foto de producto normalizada
`PUT /api/v1/negocios/{subdominio}/catalogo/productos/{id}/foto` con un cuerpo `image/jpeg`, `image/png` o `image/webp` SHALL guardar la foto como WebP de 1200 × 1500 px, girada según su orientación, recortada al centro si no es 4:5 y sin metadatos, y responder 200 con su dirección pública.

#### Scenario: Foto de producto guardada
- **GIVEN** una foto JPEG de 3000 × 4000 px con orientación girada y ubicación GPS en sus metadatos
- **WHEN** Ana la sube para el Crepe de fresa
- **THEN** la API responde 200, el archivo guardado es un WebP derecho de 1200 × 1500 px sin metadatos y la carta muestra su dirección

### Requirement: Foto rechazada sin cambios
Un cuerpo que no se decodifica como JPEG, PNG o WebP, o que supera los 40 megapíxeles, MUST responder 422 con `foto-no-valida`. Un cuerpo de más de 8 MB MUST responder 413 con `foto-demasiado-grande` sin procesarse. En ambos casos el producto SHALL conservar su foto.

#### Scenario: Archivo que no es imagen
- **GIVEN** un PDF enviado como `image/jpeg`
- **WHEN** Ana lo sube para el Crepe de fresa
- **THEN** la API responde 422 con `foto-no-valida` y el producto conserva su foto

#### Scenario: Imagen con demasiados píxeles
- **GIVEN** un PNG de 20 000 × 20 000 px que pesa menos de 8 MB
- **WHEN** Ana lo sube
- **THEN** la API responde 422 con `foto-no-valida` sin decodificar la imagen completa

#### Scenario: Foto de más de 8 MB
- **GIVEN** una imagen de 9 MB
- **WHEN** Ana la sube
- **THEN** la API responde 413 con `foto-demasiado-grande`

### Requirement: Fotos anteriores conservadas
Cada foto SHALL guardarse con un nombre nuevo. Reemplazarla o quitarla con `DELETE .../foto` MUST cambiar solo la dirección guardada en el producto o el sabor, y el archivo anterior MUST seguir disponible para los pedidos que conservan esa foto.

#### Scenario: Foto reemplazada
- **GIVEN** el Crepe de fresa con una foto y un pedido que la conserva
- **WHEN** Ana sube otra
- **THEN** el producto apunta a la nueva y la anterior sigue respondiendo 200 para el pedido

### Requirement: Foto de sabor y de fondo
`PUT /api/v1/negocios/{subdominio}/catalogo/sabores/{id}/foto` SHALL guardar un WebP cuadrado de 480 × 480 px, y `PUT .../catalogo/tema/foto-de-fondo` uno de hasta 1600 px por lado sin recortar, con las mismas validaciones de la foto de producto.

#### Scenario: Foto de sabor cuadrada
- **GIVEN** una foto de 1200 × 800 px
- **WHEN** Ana la sube para el sabor Lúcuma
- **THEN** la API guarda un WebP de 480 × 480 px y la carta lo muestra entre los sabores de la Copa Oreo

### Requirement: Fotos servidas sin exponer el almacenamiento
Con el almacenamiento en disco, la API SHALL servir cada foto en `/fotos/` con `Content-Type: image/webp` y `Cache-Control: public, max-age=31536000, immutable`. MUST NOT listar directorios ni servir archivos fuera del directorio de fotos.

#### Scenario: Ruta fuera del directorio de fotos
- **WHEN** se piden `/fotos/`, `/fotos/../.env` y `/fotos/%2e%2e/package.json`
- **THEN** la API responde 404 en las tres sin entregar contenido
