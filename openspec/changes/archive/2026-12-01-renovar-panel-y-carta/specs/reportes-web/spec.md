## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Horas de más venta
Para un período de más de un día, la vista SHALL mostrar las ventas por hora con la hora de más venta destacada, con un nombre accesible y su tabla equivalente.

#### Scenario: Horas de más venta
- **GIVEN** un reporte de siete días con más ventas a las 13 h
- **WHEN** se muestra el reporte
- **THEN** el gráfico por hora destaca las 13 h y su tabla lista las horas con ventas
