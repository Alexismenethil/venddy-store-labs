## MODIFIED Requirements

### Requirement: Período sin ventas
Un período sin cobros SHALL mostrar un estado vacío que lo explique, sin gráficos en cero, y MUST mostrar la tendencia de ventas de los últimos 14 días para que la vista no quede vacía.

#### Scenario: Reporte sin ventas
- **GIVEN** un período sin cobros
- **WHEN** se muestra el reporte
- **THEN** la web explica que no hubo ventas, no dibuja el gráfico del período y muestra la tendencia de los últimos 14 días
