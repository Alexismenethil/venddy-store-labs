## MODIFIED Requirements

### Requirement: Portada de Venddy Store
La página del dominio raíz SHALL presentar Venddy Store con un titular, capturas reales del sistema, cómo funciona en tres pasos, los módulos con su ícono y los medios de pago con su logo. MUST NOT enlazar la carta ni la pantalla de pedidos de ningún negocio. Las imágenes decorativas MUST tener texto alternativo vacío y la animación MUST respetar la preferencia de movimiento reducido.

#### Scenario: Portada de Venddy Store
- **WHEN** alguien abre `venddy.store`
- **THEN** ve el titular, las capturas del sistema, los tres pasos, los módulos con su ícono y los cinco medios de pago con su logo

#### Scenario: Portada sin enlaces a cartas
- **WHEN** alguien recorre los enlaces de la portada
- **THEN** ninguno lleva a la carta de un negocio

## REMOVED Requirements

### Requirement: Cartas de ejemplo desde la portada
**Reason**: en producción las cartas reciben pedidos reales y un visitante podría enviar pedidos falsos a un negocio.
**Migration**: la portada muestra capturas del sistema y lleva al panel con «Ingreso al negocio desde la portada».

## ADDED Requirements

### Requirement: Ingreso al negocio desde la portada
La portada SHALL pedir el subdominio del negocio y llevar a su panel del personal con el dominio y el protocolo de la visita. Un subdominio con caracteres que no sean letras minúsculas, números o guiones MUST explicarse sin navegar.

#### Scenario: Ingreso al negocio desde la portada
- **GIVEN** la portada abierta en `localhost:3000`
- **WHEN** alguien escribe «dulce-portal» y toca «Entrar»
- **THEN** la web va a `http://dulce-portal.localhost:3000/personal`
