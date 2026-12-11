# Proposal

## Why

Hoy solo el operador da de alta negocios desde `/plataforma` (RF-11), y quien quiere vender con Venddy no tiene cómo pedirlo. Los reportes muestran cifras pero no explican qué pasó. La carta toma como portada el primer plato con foto, sin que el negocio lo elija, y la web no tiene ícono. El usuario pidió IA con Gemini para crear negocios y leer reportes, con un límite diario visible que sirva también si luego se conecta otro proveedor.

## What Changes

- **Asistente con IA:** un puerto de modelo con Gemini como primer proveedor. Cupo diario de 20 consultas por negocio, 50 por operador y 5 por cuenta que se inscribe. Una falla del proveedor no consume cupo.
- **Alta propia:** `venddy.store/crear` con Google. La IA propone nombre, subdominio, tipo, paleta y carta inicial; la persona confirma y el negocio nace con un mes de vigencia. Cada cuenta de Google crea un solo negocio. Los operadores reciben un correo con Resend si hay clave, y ven el correo del dueño en `/plataforma`.
- **Operador:** «Llenar con IA» en «Nuevo negocio» completa el formulario y crea la carta propuesta.
- **Reportes:** «Lectura con IA» explica el período con un titular, hasta tres hallazgos y una sugerencia.
- **Portada:** «Crea tu negocio» en la cabecera, una sección para describir el negocio, otra con una muestra de la lectura, el enlace en el diálogo de ingreso y el ícono de Venddy.
- **Plato de portada:** el administrador elige en Diseño el plato que abre la carta.

## Capabilities

### New Capabilities

- `asistente-con-ia`: cupo diario, propuesta de negocio y lectura de ventas con un proveedor intercambiable.

### Modified Capabilities

- `negocios-de-la-plataforma`: alta propia, propuesta para el operador y aviso por correo.
- `reportes-de-ventas`: lectura con IA del período.
- `tema-de-la-carta`: plato de portada.
- `portada-web`, `plataforma-web`, `reportes-web`, `carta-web` y `catalogo-web`: las pantallas de lo anterior.

## Impact

- **Backend:** módulo `asistente` nuevo; `plataforma` (altas y avisos), `catalogo` (carta inicial y portada) y `reportes` (lectura). Migración `20261211200000_asistente_con_ia` y contrato OpenAPI.
- **Frontend:** `/crear`, portada, Reportes, Diseño, `/plataforma`, `app/icon.svg` y `app/apple-icon.png`.
- **Render:** `GEMINI_API_KEY`, con `GEMINI_MODELO`, `RESEND_API_KEY` y `CORREO_REMITENTE` opcionales. Sin clave de Gemini, producción oculta la IA y el alta propia sigue sin propuesta.
- **Fuera de alcance:** cobro en línea de la mensualidad e ícono propio por negocio.
