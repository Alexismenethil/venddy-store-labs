## MODIFIED Requirements

### Requirement: Inicio del administrador
Inicio SHALL mostrar indicadores con ícono (ventas, pedidos y ticket de hoy con su variación semanal y su curva de 14 días; clientes con cuenta y nuevos), la tendencia de 14 días, las horas pico, los medios con logo, lo más pedido con foto, los pedidos en curso, la caja y el stock bajo, con enlace a su sección. Sin ventas hoy, MUST decirlo y mantener la tendencia.

#### Scenario: Inicio con el día del negocio
- **GIVEN** ventas hoy, dos pedidos en preparación, el turno abierto y la Copa Oreo con 2 unidades
- **WHEN** Ana entra al panel
- **THEN** Inicio muestra las ventas con su variación, la tendencia, los dos pedidos, el turno abierto y la Copa Oreo con stock bajo

#### Scenario: Inicio sin ventas todavía
- **GIVEN** un negocio sin ventas hoy y con ventas la semana anterior
- **WHEN** Ana entra al panel
- **THEN** Inicio dice que todavía no hay ventas hoy y muestra la tendencia de 14 días

#### Scenario: Inicio con indicadores y gráficos
- **GIVEN** ventas en los últimos 14 días con Yape y efectivo, y un Capuchino con foto como el más vendido
- **WHEN** Ana entra al panel
- **THEN** Inicio muestra los cuatro indicadores, el ticket con su variación, las horas pico, los medios con su logo y el Capuchino con su foto
