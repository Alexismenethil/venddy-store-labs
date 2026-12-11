## ADDED Requirements

### Requirement: Portada de la carta
La carta SHALL abrir con una portada: el nombre del negocio como título principal, la foto del primer plato que tenga una, con su sección y su nombre, y «Ver la carta», que lleva a las secciones. La foto de la portada MUST tener texto alternativo vacío.

#### Scenario: Portada de la carta
- **GIVEN** una carta cuyo primer producto no tiene foto
- **WHEN** se abre la carta
- **THEN** la portada muestra el nombre del negocio, la foto del primer plato con foto, con su sección y su nombre, y «Ver la carta», que lleva a la carta

## MODIFIED Requirements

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
