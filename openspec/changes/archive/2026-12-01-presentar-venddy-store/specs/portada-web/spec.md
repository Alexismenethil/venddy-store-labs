## Purpose

Presentar Venddy Store en el dominio raíz: qué hace, cómo se usa y cómo se ve una carta real, en una sola página clara y accesible.

## ADDED Requirements

### Requirement: Portada de Venddy Store
La página del dominio raíz SHALL presentar Venddy Store con un titular y su llamada a la acción, cómo funciona en tres pasos, los módulos del sistema con su ícono y los medios de pago con su logo. Las imágenes decorativas MUST tener texto alternativo vacío y la animación MUST respetar la preferencia de movimiento reducido.

#### Scenario: Portada de Venddy Store
- **WHEN** alguien abre `venddy.store`
- **THEN** ve el titular, los tres pasos, los módulos con su ícono y los cinco medios de pago con su logo

### Requirement: Cartas de ejemplo desde la portada
La portada SHALL enlazar las cartas de ejemplo con el dominio y el protocolo de la visita.

#### Scenario: Cartas de ejemplo desde la portada
- **GIVEN** la portada abierta en `localhost:3000`
- **WHEN** alguien busca la carta de Dulce Portal
- **THEN** el enlace lleva a `http://dulce-portal.localhost:3000`
