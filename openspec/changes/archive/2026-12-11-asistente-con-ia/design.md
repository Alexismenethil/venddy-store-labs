# Design

## Decisiones

### 1. Un puerto para cualquier proveedor

`ModeloDeLenguaje.generar({ instrucciones, esquema })` devuelve JSON. `ModeloGemini` llama a `generateContent` con salida estructurada y el modelo de `GEMINI_MODELO`, por defecto `gemini-3.8-flash`. Sin clave, en desarrollo responde un modelo de demostración; en producción la IA queda oculta. Cambiar de proveedor es agregar otra clase con el mismo puerto.

### 2. Cupo atómico por día de Lima

`consumos_de_ia (ambito, fecha, usadas)` guarda el uso con ámbitos `negocio:<id>`, `operador:<correo>` y `alta:<correo>`. Tomar una consulta es un `INSERT … ON CONFLICT … DO UPDATE … WHERE usadas < limite RETURNING usadas`, así dos pedidos a la vez no pasan el límite. Si el proveedor falla o su respuesta no sirve, la consulta se devuelve. Cada respuesta incluye el cupo para mostrar «Te quedan X de Y consultas a la IA hoy».

### 3. Respuesta que no se confía

La propuesta se normaliza antes de usarla:

- Los precios llegan en soles y se pasan a céntimos, de S/ 1 a S/ 500.
- Hay como máximo 6 secciones, 8 productos por sección y 3 tamaños por producto.
- La paleta sale de la lista de Venddy y el subdominio sale del texto.

Si no queda nada útil, la API responde 503 y devuelve la consulta.

### 4. Alta propia con la misma identidad de Google

`/api/v1/altas` usa el verificador de Google de los operadores, sin crear sesión. `negocios.correo_del_dueno` es único y asegura un negocio por cuenta. El alta reutiliza la del operador: negocio, primer administrador, estación principal y carta inicial, todo en una transacción. Si el subdominio propuesto está ocupado, se prueban los sufijos `-2` a `-9`. El correo a los operadores sale después del alta y su falla solo se registra.

### 5. Plato de portada

`temas_de_carta.plato_de_portada` guarda el producto elegido, que debe tener foto. La carta usa ese plato; si ya no tiene foto o no está, usa el primero con foto, como antes.
