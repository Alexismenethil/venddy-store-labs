import { moverDias } from '@/componentes/reportes/fechas';
import type { PeriodoDelReporte, ReporteDeVentas } from '@/lib/api-de-reportes';

export function reporteDePrueba(
  periodo: PeriodoDelReporte,
  cambios: Partial<ReporteDeVentas> = {},
): ReporteDeVentas {
  const dias = Array.from(
    {
      length: Math.round((Date.parse(periodo.hasta) - Date.parse(periodo.desde)) / 86_400_000) + 1,
    },
    (_, i) => moverDias(periodo.desde, i),
  );
  return {
    ...periodo,
    zonaHoraria: 'America/Lima',
    resumen: { ventasCentimos: 15000, comprobantes: 5, ticketPromedioCentimos: 3000, unidades: 9 },
    referencia: {
      desde: moverDias(periodo.desde, -7),
      hasta: moverDias(periodo.hasta, -7),
      ventasCentimos: 12000,
      comprobantes: 5,
      ticketPromedioCentimos: 2400,
      variaciones: { ventas: 0.25, comprobantes: 0, ticketPromedio: 0.25 },
    },
    porDia: dias.map((fecha, i) => ({
      fecha,
      ventasCentimos: i === 0 ? 15000 : 0,
      comprobantes: i === 0 ? 5 : 0,
    })),
    porHora: Array.from({ length: 24 }, (_, hora) => ({
      hora,
      ventasCentimos: hora === 13 ? 15000 : 0,
      comprobantes: hora === 13 ? 5 : 0,
    })),
    mediosDePago: [
      { medio: 'efectivo', montoCentimos: 9000, cobros: 3 },
      { medio: 'yape', montoCentimos: 6000, cobros: 2 },
      { medio: 'plin', montoCentimos: 0, cobros: 0 },
      { medio: 'tarjeta', montoCentimos: 0, cobros: 0 },
      { medio: 'transferencia', montoCentimos: 0, cobros: 0 },
    ],
    productos: [
      {
        productoId: 'p1',
        nombre: 'Capuchino',
        unidades: 6,
        importeCentimos: 9000,
        foto: '/demo/productos/capuchino.webp',
      },
      {
        productoId: 'p2',
        nombre: 'Torta de chocolate',
        unidades: 3,
        importeCentimos: 6000,
        foto: null,
      },
    ],
    anulados: { pedidos: 0, totalCentimos: 0 },
    turnos: [],
    ...cambios,
  };
}
