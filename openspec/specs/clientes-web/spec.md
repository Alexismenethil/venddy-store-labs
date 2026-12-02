# clientes-web Specification

## Purpose

Mostrar al administrador a sus clientes con cuenta de forma clara: cuántos son, quiénes vuelven más y cómo encontrar a uno.

## Requirements

### Requirement: Clientes en el panel
La sección Clientes SHALL mostrar el total de clientes, los nuevos y los frecuentes, los destacados que más vuelven y la lista con foto o inicial, pedidos, gasto y última visita. La búsqueda MUST pedir la lista a la API después de una pausa al escribir y volver a la primera página. Con más de una página, MUST ofrecer Anterior y Siguiente con la página actual. Sin clientes, MUST explicar cómo llegan.

#### Scenario: Clientes en el panel
- **GIVEN** Valeria, Diego y Carla con pedidos en `dulce-portal`
- **WHEN** Ana abre Clientes
- **THEN** ve los indicadores, a los tres en el podio y la lista con sus gastos

#### Scenario: Buscar un cliente en el panel
- **GIVEN** la lista de clientes en pantalla
- **WHEN** Ana escribe «dieg»
- **THEN** la web pide la lista con `buscar=dieg` y muestra solo a Diego

#### Scenario: Panel sin clientes
- **GIVEN** un negocio sin clientes con cuenta
- **WHEN** Ana abre Clientes
- **THEN** la web explica que los clientes aparecen al entrar con su cuenta desde la carta

#### Scenario: Clientes por páginas en el panel
- **GIVEN** 45 clientes en `dulce-portal`
- **WHEN** Ana toca «Siguiente»
- **THEN** la web pide la página 2 y muestra «Página 2 de 3»
