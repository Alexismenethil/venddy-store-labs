# Spec Delta

## ADDED Requirements

### Requirement: Portada con el plato elegido
La portada de la carta SHALL mostrar el plato que eligió el negocio si sigue con foto. Si no eligió ninguno o el elegido ya no tiene foto, muestra el primer plato con foto.

#### Scenario: Portada con el plato elegido
- **GIVEN** una carta cuyo plato de portada es el Capuchino de Cafés
- **WHEN** se abre la carta
- **THEN** la portada muestra el Capuchino con su sección, no el primer plato con foto
