# reportes-web Specification

## Purpose

Mostrar al administrador cómo vende su negocio en una vista clara: cuánto, contra qué, cuándo, con qué medios, qué productos y cómo cerró la caja, con su descarga.

## Requirements

### Requirement: Reportes en el panel
La sección Reportes SHALL abrir con el reporte diario de hoy y ofrecer las escalas Diario, Semanal, Mensual y Anual, cada una con flechas para ir al período anterior o al siguiente sin pasar de hoy, además de un Rango propio de hasta un año. La semana MUST ir de lunes a domingo, el período en curso MUST llegar hasta hoy y el año MUST verse por meses. Al cambiar de período, el reporte anterior MUST quedar atenuado y marcado como ocupado hasta que llegue el nuevo.

#### Scenario: Período elegido con un toque
- **GIVEN** el reporte de hoy en pantalla
- **WHEN** Ana toca «Semanal»
- **THEN** la web pide desde el lunes de esta semana hasta hoy y titula el reporte con esas fechas

#### Scenario: Reporte que cambia sin saltos
- **GIVEN** un reporte en pantalla
- **WHEN** Ana pide otro período
- **THEN** el reporte anterior queda atenuado y ocupado hasta que llega el nuevo

#### Scenario: Mes anterior con la flecha
- **GIVEN** el reporte mensual de diciembre
- **WHEN** Ana toca «Período anterior»
- **THEN** la web pide del 1 al 30 de noviembre y deja avanzar de nuevo hasta diciembre

#### Scenario: Año por meses
- **GIVEN** el reporte anual en pantalla
- **WHEN** se muestra el gráfico
- **THEN** las ventas aparecen por mes, con su tabla de meses

### Requirement: Cifra comparada
La cifra principal SHALL mostrar las ventas del período y su variación frente a la referencia, con el monto de la referencia. Si la referencia no tuvo ventas, MUST decirlo sin mostrar un porcentaje.

#### Scenario: Cifra comparada con la referencia
- **GIVEN** ventas de S/ 150.00 contra S/ 120.00 en la referencia
- **WHEN** se muestra el reporte
- **THEN** la web muestra S/ 150.00 y «+25 %» con «vs. S/ 120.00»

#### Scenario: Período sin referencia
- **GIVEN** un período cuya referencia no tuvo ventas
- **WHEN** se muestra el reporte
- **THEN** la web dice que no hubo ventas para comparar y no muestra porcentaje

### Requirement: Gráfico accesible
El gráfico de ventas por día, o por hora cuando el período es un día, SHALL tener un nombre accesible con el total y una tabla equivalente para lectores de pantalla.

#### Scenario: Gráfico con su tabla
- **GIVEN** un reporte de siete días
- **WHEN** se muestra el gráfico
- **THEN** tiene un nombre accesible y su tabla lista los siete días con sus ventas

### Requirement: Medios, productos y caja
La vista SHALL mostrar los medios de pago en una dona, con su logo, su monto y su parte del total, los productos más vendidos con su foto y una barra proporcional a su importe, y los turnos con su arqueo. Un turno con faltante MUST verse resaltado.

#### Scenario: Faltante de caja resaltado
- **GIVEN** un turno con una diferencia de −S/ 2.00
- **WHEN** se muestra la caja del período
- **THEN** la fila del turno lo marca como faltante

#### Scenario: Medios y productos con imagen
- **GIVEN** un reporte con cobros por Yape y en efectivo y un Capuchino con foto
- **WHEN** se muestra el reporte
- **THEN** la dona y su leyenda muestran cada medio con su logo y su porcentaje, y el Capuchino aparece con su foto y su barra

### Requirement: Período sin ventas
Un período sin cobros SHALL mostrar un estado vacío que lo explique, sin gráficos en cero, y MUST mostrar la tendencia de ventas de los últimos 14 días para que la vista no quede vacía.

#### Scenario: Reporte sin ventas
- **GIVEN** un período sin cobros
- **WHEN** se muestra el reporte
- **THEN** la web explica que no hubo ventas, no dibuja el gráfico del período y muestra la tendencia de los últimos 14 días

### Requirement: Descarga del reporte
«Descargar CSV» SHALL descargar el archivo del período con la sesión del administrador, con el nombre `ventas-<subdominio>-<desde>-<hasta>.csv`.

#### Scenario: Descarga del reporte
- **GIVEN** el reporte de siete días en pantalla
- **WHEN** Ana toca «Descargar CSV»
- **THEN** la web descarga `ventas-cafe-alameda-<desde>-<hasta>.csv` con la sesión

#### Scenario: Reporte del día desde la web
- **GIVEN** un cobro hecho hoy en Café Alameda
- **WHEN** Ana abre Reportes
- **THEN** ve las ventas de hoy con ese cobro y descarga su CSV

### Requirement: Horas de más venta
Para un período de más de un día, la vista SHALL mostrar las ventas por hora con la hora de más venta destacada, con un nombre accesible y su tabla equivalente.

#### Scenario: Horas de más venta
- **GIVEN** un reporte de siete días con más ventas a las 13 h
- **WHEN** se muestra el reporte
- **THEN** el gráfico por hora destaca las 13 h y su tabla lista las horas con ventas

### Requirement: Lectura con IA en Reportes
Si la IA está disponible, Reportes SHALL mostrar «Lectura con IA» bajo el resumen, con el cupo del día y «Leer este período». La lectura muestra el titular, los hallazgos y la sugerencia, y actualiza el cupo. Sin cupo, el botón MUST quedar deshabilitado; sin IA, la sección no aparece.

#### Scenario: Lectura con IA en Reportes
- **WHEN** la administradora toca «Leer este período»
- **THEN** ve el titular, dos hallazgos, la sugerencia y «Te quedan 19 de 20 consultas a la IA hoy»

#### Scenario: Lectura con IA sin cupo
- **GIVEN** el negocio ya usó sus 20 consultas de hoy
- **WHEN** abre Reportes
- **THEN** ve «Usaste las 20 consultas a la IA de hoy» y el botón deshabilitado

### Requirement: Asistente flotante del panel
Cuando la IA está activa, el panel del administrador SHALL mostrar un botón flotante que abre un chat con el asistente. El chat SHALL ofrecer preguntas frecuentes, entre ellas la lectura de la semana, aceptar preguntas escritas o dictadas por voz cuando el navegador lo permite, y mostrar el cupo de hoy.

#### Scenario: Asistente flotante del panel
- **WHEN** el administrador abre el asistente, pide la lectura de la semana y escribe una pregunta
- **THEN** ve la lectura y la respuesta en la conversación, con el cupo actualizado

#### Scenario: Pregunta dictada por voz
- **WHEN** el administrador toca el micrófono y dicta su pregunta
- **THEN** la pregunta se envía al terminar de hablar y la respuesta aparece en la conversación
