# clientes-web Specification

## Purpose

Mostrar al administrador a sus clientes con cuenta de forma clara: cuántos son, quiénes vuelven más y cómo encontrar a uno.

## Requirements

### Requirement: Clientes en el panel
La sección Clientes SHALL mostrar el total de clientes, los nuevos y los frecuentes, los tres que más vuelven y la lista con pedidos, gasto y última visita. La búsqueda MUST pedir la lista a la API después de una pausa al escribir. Sin clientes, MUST explicar cómo llegan.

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
