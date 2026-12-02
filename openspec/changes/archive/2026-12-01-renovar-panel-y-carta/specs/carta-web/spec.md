## ADDED Requirements

### Requirement: Buscador de la carta
La carta SHALL ofrecer un buscador que filtre los productos de todas las secciones por nombre o descripción, sin distinguir tildes ni mayúsculas, y que anuncie cuántos encontró. Sin coincidencias, MUST decirlo y ofrecer volver a la carta completa. Borrar la búsqueda o pulsar Escape MUST devolver la carta por secciones.

#### Scenario: Buscar en la carta
- **GIVEN** la carta de `dulce-portal` en pantalla
- **WHEN** el comensal escribe «fresa»
- **THEN** la web muestra solo los productos con «fresa» en el nombre o la descripción y anuncia cuántos son

#### Scenario: Búsqueda sin resultados en la carta
- **GIVEN** la carta de `dulce-portal` en pantalla
- **WHEN** el comensal escribe «pizza»
- **THEN** la web dice que no encontró «pizza» y ofrece ver la carta completa
