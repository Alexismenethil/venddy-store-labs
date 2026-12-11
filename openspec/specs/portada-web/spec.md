# portada-web Specification

## Purpose

Presentar Venddy Store en el dominio raíz: qué hace, cómo se usa y cómo se ve una carta real, en una sola página clara y accesible.

## Requirements

### Requirement: Portada de Venddy Store
La página del dominio raíz SHALL presentar Venddy Store en una sola vista oscura: un titular con el tipo de negocio que cambia, una línea de apoyo, el botón «Ingresar a mi negocio» y una escena de platos que emergen de la oscuridad y, con un puntero, lo siguen con profundidad y una luz. MUST NOT enlazar la carta ni la pantalla de pedidos de ningún negocio. Con movimiento reducido, el titular y la escena MUST quedarse quietos. Las fotos decorativas MUST tener texto alternativo vacío.

#### Scenario: Portada de Venddy Store
- **WHEN** alguien abre `venddy.store`
- **THEN** ve el titular con su nombre accesible fijo, la escena de platos con texto alternativo vacío y el botón «Ingresar a mi negocio»

#### Scenario: Portada sin enlaces a cartas
- **WHEN** alguien recorre los enlaces de la portada
- **THEN** ninguno lleva a la carta de un negocio

### Requirement: Ingreso al negocio desde la portada
«Ingresar a mi negocio» SHALL abrir un diálogo que pide el subdominio y lleva al panel del personal con el dominio y el protocolo de la visita. Un subdominio con caracteres que no sean letras minúsculas, números o guiones MUST explicarse sin navegar.

#### Scenario: Ingreso al negocio desde la portada
- **GIVEN** la portada abierta en `localhost:3000`
- **WHEN** alguien toca «Ingresar a mi negocio», escribe «dulce-portal» y toca «Entrar»
- **THEN** la web va a `http://dulce-portal.localhost:3000/personal`
