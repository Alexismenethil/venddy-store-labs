# reportes-web Specification

## Purpose

Mostrar al administrador cómo vende su negocio en una vista clara: cuánto, contra qué, cuándo, con qué medios, qué productos y cómo cerró la caja, con su descarga.

## Requirements

### Requirement: Reportes en el panel
La sección Reportes SHALL abrir con el reporte de hoy y ofrecer Hoy, Ayer, 7 días, 30 días y Este mes, además de un rango propio. Al cambiar de período, el reporte anterior MUST quedar atenuado y marcado como ocupado hasta que llegue el nuevo.

#### Scenario: Período elegido con un toque
- **GIVEN** el reporte de hoy en pantalla
- **WHEN** Ana toca «7 días»
- **THEN** la web pide los últimos siete días y muestra ese rango

#### Scenario: Reporte que cambia sin saltos
- **GIVEN** un reporte en pantalla
- **WHEN** Ana pide otro período
- **THEN** el reporte anterior queda atenuado y ocupado hasta que llega el nuevo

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
La vista SHALL mostrar los medios de pago con su parte del total, los productos más vendidos y los turnos con su arqueo. Un turno con faltante MUST verse resaltado.

#### Scenario: Faltante de caja resaltado
- **GIVEN** un turno con una diferencia de −S/ 2.00
- **WHEN** se muestra la caja del período
- **THEN** la fila del turno lo marca como faltante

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
