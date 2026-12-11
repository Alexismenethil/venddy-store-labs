# portada-web Specification

## Purpose

Presentar Venddy Store en el dominio raíz: qué hace, cómo se usa y cómo se ve una carta real, en una sola página clara y accesible.

## Requirements

### Requirement: Portada de Venddy Store
La página del dominio raíz SHALL abrir con una vista oscura: un titular con el tipo de negocio que cambia, una línea de apoyo, el botón «Ingresar a mi negocio» y una escena de platos que emergen de la oscuridad y, con un puntero, lo siguen con profundidad y una luz. MUST NOT enlazar la carta ni la pantalla de pedidos de ningún negocio. Con movimiento reducido, el titular y la escena MUST quedarse quietos. Las fotos decorativas MUST tener texto alternativo vacío.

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

### Requirement: Crear un negocio desde la portada
La portada SHALL ofrecer «Crea tu negocio» en la cabecera y una sección para describir el negocio que lleva a `/crear?idea=…`. También SHALL mostrar una muestra del asistente del panel con sus preguntas frecuentes. El diálogo de ingreso SHALL enlazar «Crea tu negocio con IA».

#### Scenario: Crear desde la portada
- **WHEN** alguien recorre la portada
- **THEN** encuentra «Crea tu negocio» y «Crea tu negocio con IA» hacia `/crear`, el campo de la idea que la envía a `/crear` y la muestra del asistente con «Preguntas frecuentes»

### Requirement: Alta propia guiada
`/crear` SHALL pedir la cuenta de Google; si ya tiene negocio, lleva a su panel. Si no, pide describir el negocio con la idea de la portada, muestra el cupo y presenta la propuesta con su carta y su paleta. La persona confirma nombre, dirección, tipo, su nombre y su PIN, y al crear ve el PIN una vez y «Abrir mi panel». Sin IA, pide los datos sin propuesta. En un subdominio, `/crear` MUST responder 404.

#### Scenario: Alta guiada con IA
- **GIVEN** una cuenta sin negocio que llega con la idea «Cafetería en Barranco con postres»
- **WHEN** toca «Proponer con IA» y luego «Crear mi negocio»
- **THEN** ve la carta propuesta, los datos llenos con su nombre de Google, su PIN y «Abrir mi panel» hacia el panel del negocio

#### Scenario: Cuenta que ya tiene negocio
- **WHEN** entra una cuenta que ya creó «Café Alameda»
- **THEN** ve «Ya tienes Café Alameda» y «Abrir mi panel»

#### Scenario: Cupo de la IA agotado al crear
- **WHEN** la cuenta ya usó sus consultas del día y pide otra propuesta
- **THEN** la página explica que vuelva mañana

#### Scenario: Alta sin IA disponible
- **GIVEN** la IA no disponible
- **WHEN** la persona continúa y crea el negocio con una cuenta que ya tiene uno
- **THEN** llena los datos sin propuesta y la página explica que su cuenta ya tiene un negocio

### Requirement: Ícono de Venddy
La web SHALL usar como ícono la «v» del sello de Venddy sobre papel, para las pestañas del navegador y para la pantalla de inicio de iOS.

#### Scenario: Ícono de Venddy en el navegador
- **WHEN** se revisan los íconos de la web
- **THEN** `icon.svg` dibuja la «v» azul sobre papel y `apple-icon.png` mide 180 × 180
