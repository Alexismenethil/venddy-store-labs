# reportes-de-ventas Specification

## Purpose

Dar al administrador de cada negocio las ventas cobradas de un rango de fechas, con su comparación, su detalle y su exportación, con importes que coinciden con las operaciones guardadas.

## Requirements

### Requirement: Ventas de un rango
`GET /api/v1/negocios/{subdominio}/reportes/ventas?desde=AAAA-MM-DD&hasta=AAAA-MM-DD` SHALL responder 200 con las ventas cobradas del rango: total, comprobantes, ticket promedio y unidades. Las fechas MUST leerse en America/Lima, desde las 00:00 del primer día hasta el final del último.

#### Scenario: Ventas de un día
- **GIVEN** en Café Alameda dos cobros de hoy, de S/ 30.00 y S/ 20.00, y uno de ayer de S/ 15.00
- **WHEN** Ana consulta el reporte de hoy
- **THEN** la API responde 200 con ventas de S/ 50.00, dos comprobantes y un ticket promedio de S/ 25.00

#### Scenario: Cobro de medianoche en su día local
- **GIVEN** un cobro hecho a las 23:30 de Lima, que en UTC ya es el día siguiente
- **WHEN** Ana consulta el día de Lima en que ocurrió
- **THEN** el cobro cuenta en ese día y no en el siguiente

### Requirement: Comparación con la referencia
Un rango de hasta siete días SHALL compararse con los mismos días de la semana anterior; uno de hasta 31 días, con las mismas fechas del mes anterior; y uno más largo, con las mismas fechas del año anterior. Si el rango termina el último día de un mes, la referencia MUST terminar el último día de su mes. La respuesta MUST traer las fechas de la referencia con sus ventas, comprobantes y ticket promedio.

#### Scenario: Día comparado con la semana pasada
- **GIVEN** un martes
- **WHEN** Ana consulta ese día
- **THEN** la referencia es el martes anterior

#### Scenario: Semana comparada con la anterior
- **GIVEN** un rango de siete días
- **WHEN** Ana lo consulta
- **THEN** la referencia son los siete días inmediatamente anteriores

#### Scenario: Mes comparado con el anterior
- **GIVEN** noviembre del 1 al 30
- **WHEN** Ana consulta ese mes
- **THEN** la referencia va del 1 al 31 de octubre

#### Scenario: Año comparado con el anterior
- **GIVEN** el año 2025 completo
- **WHEN** Ana lo consulta
- **THEN** la referencia es el año 2024 completo

### Requirement: Ventas por día y por hora
La respuesta SHALL traer cada día del rango, en cero si no hubo cobros, y las 24 horas locales con lo cobrado en cada una.

#### Scenario: Días sin ventas en cero
- **GIVEN** cobros hace dos días y hoy, y ninguno ayer
- **WHEN** Ana consulta los últimos tres días
- **THEN** ayer aparece con S/ 0.00 y cero comprobantes

### Requirement: Medios de pago
La respuesta SHALL sumar lo cobrado con cada medio de pago, sin el vuelto.

#### Scenario: Cobro mixto repartido
- **GIVEN** un cobro de S/ 50.00 con S/ 30.00 en efectivo, recibidos con un billete de S/ 40.00, y S/ 20.00 por Yape
- **WHEN** Ana consulta el reporte
- **THEN** el efectivo suma S/ 30.00 y Yape S/ 20.00

### Requirement: Productos más vendidos
La respuesta SHALL listar hasta diez productos ordenados por importe, con sus unidades y la foto con la que se vendieron por última vez, o `null` si no tenían. MUST contar solo los pedidos cobrados y descontar las unidades retiradas.

#### Scenario: Unidades retiradas fuera del ranking
- **GIVEN** un pedido de tres Capuchinos con uno retirado antes de cobrarlo
- **WHEN** Ana consulta el reporte
- **THEN** el Capuchino suma dos unidades con su importe cobrado

#### Scenario: Productos vendidos con su foto
- **GIVEN** un Capuchino con foto cobrado hoy
- **WHEN** Ana consulta el reporte de hoy
- **THEN** el Capuchino trae la dirección de su foto

### Requirement: Anulados aparte
Los pedidos anulados en el rango SHALL informarse aparte, con su cantidad y su importe, y MUST NOT sumarse a las ventas.

#### Scenario: Anulados fuera de las ventas
- **GIVEN** un pedido de S/ 12.00 anulado hoy y un cobro de S/ 30.00
- **WHEN** Ana consulta el reporte de hoy
- **THEN** las ventas son S/ 30.00 y aparece un anulado por S/ 12.00

### Requirement: Caja del período
La respuesta SHALL listar los turnos abiertos en el rango con fondo, efectivo esperado, contado, diferencia y cantidad de cobros. Un turno todavía abierto MUST aparecer sin arqueo.

#### Scenario: Arqueo del turno en el reporte
- **GIVEN** un turno de hoy cerrado con un faltante de S/ 2.00
- **WHEN** Ana consulta el reporte de hoy
- **THEN** el turno aparece con su diferencia de −S/ 2.00

### Requirement: Exportación en CSV
`GET /api/v1/negocios/{subdominio}/reportes/ventas.csv` con el mismo rango SHALL responder `text/csv` en UTF-8, con un comprobante por fila: fecha y hora local, nota, mesa, cajero, total, cada medio y vuelto. Sus totales MUST sumar las ventas del reporte. Una celda que empieza con `=`, `+`, `-` o `@` MUST llevar un apóstrofo delante.

#### Scenario: CSV que cuadra con el reporte
- **GIVEN** los cobros de hoy en Café Alameda
- **WHEN** Ana descarga el CSV de hoy
- **THEN** trae una fila por nota de venta y sus totales suman las ventas del reporte

#### Scenario: Celda con fórmula neutralizada
- **GIVEN** un cobro de una mesa llamada «=SUMA(1;2)»
- **WHEN** Ana descarga el CSV
- **THEN** la celda de la mesa empieza con un apóstrofo

### Requirement: Reporte del negocio con permiso
Las rutas de reportes SHALL exigir `consultar-reportes` y MUST incluir solo los datos del negocio de la sesión.

#### Scenario: Reporte sin permiso
- **GIVEN** Luis con rol `caja`
- **WHEN** consulta el reporte de Café Alameda
- **THEN** la API responde 403 con `permiso-denegado`

#### Scenario: Reporte con las ventas de un solo negocio
- **GIVEN** cobros de hoy en Café Alameda y en Dulce Portal
- **WHEN** Ana de Café Alameda consulta el reporte de hoy
- **THEN** el reporte suma solo los cobros de Café Alameda

### Requirement: Rango de hasta un año
`desde` y `hasta` SHALL ser fechas `AAAA-MM-DD`, con `desde` anterior o igual a `hasta`, `hasta` no posterior a hoy en Lima y 366 días como máximo. Un rango que no cumple MUST responder 422 con `rango-no-valido`.

#### Scenario: Rango invertido
- **WHEN** Ana consulta desde hoy hasta hace diez días
- **THEN** la API responde 422 con `rango-no-valido`

#### Scenario: Rango de más de un año
- **WHEN** Ana consulta un rango de 367 días
- **THEN** la API responde 422 con `rango-no-valido`

### Requirement: Lectura con IA del período
`GET /reportes/lectura` SHALL dar el estado del asistente y el cupo del negocio. `POST /reportes/lectura` con `desde` y `hasta` SHALL leer con la IA el reporte de ese rango. Ambas rutas MUST exigir el permiso de reportes.

#### Scenario: Lectura con IA desde Reportes
- **GIVEN** una administradora con su sesión
- **WHEN** pide la lectura de hoy
- **THEN** recibe la lectura con el cupo en 1 de 20, y Caja recibe 403
