# asistente-con-ia Specification

## Purpose

Dar a dueños, administradores y operadores una IA que propone negocios y explica las ventas, con un cupo diario por persona o negocio que no depende del proveedor del modelo.

## Requirements

### Requirement: Cupo diario de la IA
La API SHALL contar las consultas a la IA por día de Lima: 20 por negocio, 50 por operador y 5 por cuenta que se inscribe. Al llegar al límite MUST responder 429 `cupo-de-ia-agotado` sin llamar al proveedor. Si el proveedor falla o su respuesta no sirve, MUST responder 503 `asistente-sin-respuesta` y devolver la consulta. Cada respuesta incluye el cupo: usadas, límite y las que quedan.

#### Scenario: Cupo diario agotado
- **GIVEN** un negocio que ya usó sus 20 consultas de hoy
- **WHEN** pide otra lectura
- **THEN** la API responde `cupo-de-ia-agotado`, no llama al proveedor y el estado muestra 0 restantes

#### Scenario: Proveedor caído sin consumir el cupo
- **GIVEN** el proveedor de IA sin respuesta
- **WHEN** una cuenta pide una propuesta
- **THEN** la API responde `asistente-sin-respuesta`, registra la falla y la cuenta conserva su cupo

### Requirement: Propuesta de negocio con IA
Desde una descripción de 10 a 500 caracteres, la API SHALL proponer nombre, subdominio, tipo, paleta y una carta inicial. MUST pasar los precios de soles a céntimos y aceptar solo precios de S/ 1 a S/ 500. Admite hasta 6 secciones, 8 productos por sección y 3 tamaños, sin repetidos, y solo paletas de Venddy.

#### Scenario: Propuesta de negocio desde una descripción
- **WHEN** un operador describe «Cafetería de especialidad en Barranco, con sánguches»
- **THEN** recibe la propuesta normalizada: subdominio sin tildes, paleta válida, sin secciones vacías ni productos repetidos y con precios en céntimos

### Requirement: Lectura de ventas con IA
Con el reporte de un período, la API SHALL pedir a la IA un titular, de 1 a 3 hallazgos y una sugerencia. Para eso le pasa las ventas, la comparación con la referencia, las mejores horas, los productos y los medios de pago.

#### Scenario: Lectura de las ventas del periodo
- **GIVEN** un reporte con S/ 1240.00 en 80 comprobantes, 24 % más que la referencia
- **WHEN** el negocio pide la lectura
- **THEN** la IA recibe esas cifras y la API devuelve como mucho 3 hallazgos con el cupo restante

### Requirement: Proveedor intercambiable
La IA SHALL usarse por un puerto que recibe instrucciones y un esquema JSON. Con `GEMINI_API_KEY`, la API MUST usar Gemini con salida estructurada y el modelo de `GEMINI_MODELO`. Sin clave, en desarrollo MUST responder un modelo de demostración. En producción la IA queda no disponible y responde 503 `asistente-no-disponible`.

#### Scenario: Gemini con salida estructurada
- **WHEN** la API consulta a Gemini
- **THEN** llama a `generateContent` del modelo configurado con la clave en `x-goog-api-key`, pide JSON con el esquema y lee el texto de la respuesta

#### Scenario: Asistente sin clave del proveedor
- **GIVEN** la API sin proveedor de IA
- **WHEN** alguien consulta el estado o pide una lectura
- **THEN** el estado indica que no está disponible y la lectura responde `asistente-no-disponible`

### Requirement: Preguntas al asistente del negocio
El administrador SHALL poder preguntar en lenguaje natural por las ventas de un rango de fechas. La API SHALL responder solo con las cifras de ese rango y descontar la consulta del cupo diario del negocio.

#### Scenario: Pregunta al asistente del negocio
- **WHEN** el administrador pregunta qué vendió más en un rango con ventas
- **THEN** el asistente recibe la pregunta con las cifras del rango, responde en pocas oraciones y el cupo baja en una consulta
