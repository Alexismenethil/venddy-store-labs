# Spec Delta

## ADDED Requirements

### Requirement: Alta del operador con IA
Si la IA está disponible, «Nuevo negocio» SHALL ofrecer «Llenar con IA» con el cupo del operador. La propuesta completa nombre, subdominio y tipo, y muestra un resumen de la carta que el operador puede quitar; el alta envía esa carta. La lista de negocios MUST mostrar el correo del dueño en las altas propias.

#### Scenario: Alta del operador con IA
- **WHEN** el operador describe una cafetería y toca «Proponer»
- **THEN** el formulario queda con «Café Aurora», `cafe-aurora` y Cafetería, muestra «Cafés · 2 productos» y el alta envía la carta

#### Scenario: Negocio creado por su dueño
- **WHEN** la lista incluye un negocio creado desde `/crear`
- **THEN** muestra «Se registró solo» con el correo del dueño
