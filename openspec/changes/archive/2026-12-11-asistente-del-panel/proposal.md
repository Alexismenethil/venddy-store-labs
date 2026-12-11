## Why

La lectura con IA se cortaba a los 30 segundos y quedaba en una tarjeta suelta. El dueño quiere conversar con un asistente desde cualquier pantalla del panel.

## What Changes

- La API responde preguntas sobre las ventas de un rango con el cupo diario del negocio.
- Gemini razona en nivel medio para lecturas y propuestas, en nivel bajo para las preguntas del chat, y la API espera hasta 60 segundos.
- El panel del administrador muestra un botón flotante con un chat, preguntas frecuentes y la lectura de la semana.
- La portada muestra el asistente en lugar de la tarjeta de lectura.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `asistente-con-ia`: preguntas al asistente del negocio.
- `reportes-web`: asistente flotante del panel.
- `portada-web`: muestra del asistente.

## Impact

API de reportes, contrato, adaptador de Gemini, panel del administrador y portada.
