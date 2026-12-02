import { celdaDeTexto, csvDeVentas } from '../../src/modulos/reportes/dominio/csv';
import {
  diasDe,
  enHoraLocal,
  referenciaDe,
  validarPeriodo,
} from '../../src/modulos/reportes/dominio/periodo';
import { armarReporte, variacion } from '../../src/modulos/reportes/dominio/reporte';

const HOY = '2026-12-01';

describe('período del reporte', () => {
  test('acepta un rango válido y lista sus días', () => {
    expect(validarPeriodo({ desde: '2026-11-29', hasta: HOY }, HOY)).toEqual({
      desde: '2026-11-29',
      hasta: HOY,
    });
    expect(diasDe({ desde: '2026-11-29', hasta: HOY })).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
    ]);
  });

  test.each([
    ['2026-02-30', '2026-03-01'],
    ['2026-13-01', HOY],
    ['2026-12-1', HOY],
    [HOY, '2026-11-30'],
    ['2026-12-01', '2026-12-02'],
    ['2025-11-30', HOY],
  ])('rechaza %s → %s con rango-no-valido', (desde, hasta) => {
    expect(() => validarPeriodo({ desde, hasta }, HOY)).toThrow(
      expect.objectContaining({ codigo: 'rango-no-valido' }),
    );
  });

  test('compara un día con el mismo día de la semana anterior y un rango con el anterior', () => {
    expect(referenciaDe({ desde: HOY, hasta: HOY })).toEqual({
      desde: '2026-11-24',
      hasta: '2026-11-24',
    });
    expect(referenciaDe({ desde: '2026-11-25', hasta: HOY })).toEqual({
      desde: '2026-11-18',
      hasta: '2026-11-24',
    });
  });

  test('Mes comparado con el anterior', () => {
    expect(referenciaDe({ desde: '2026-11-01', hasta: '2026-11-30' })).toEqual({
      desde: '2026-10-01',
      hasta: '2026-10-31',
    });
    expect(referenciaDe({ desde: '2026-03-01', hasta: '2026-03-15' })).toEqual({
      desde: '2026-02-01',
      hasta: '2026-02-15',
    });
  });

  test('Año comparado con el anterior', () => {
    expect(referenciaDe({ desde: '2025-01-01', hasta: '2025-12-31' })).toEqual({
      desde: '2024-01-01',
      hasta: '2024-12-31',
    });
    expect(referenciaDe({ desde: '2024-01-01', hasta: '2024-02-29' })).toEqual({
      desde: '2023-01-01',
      hasta: '2023-02-28',
    });
  });

  test('lee la fecha y la hora en Lima', () => {
    expect(enHoraLocal(new Date('2026-12-02T04:30:00Z'))).toEqual({
      fecha: '2026-12-01',
      hora: '23:30',
    });
  });
});

describe('armado del reporte', () => {
  const base = {
    periodo: { desde: '2026-11-30', hasta: HOY },
    mediosDePago: ['efectivo', 'yape', 'plin', 'tarjeta', 'transferencia'] as const,
    referencia: { desde: '2026-11-28', hasta: '2026-11-29' },
    ventasDeLaReferencia: [
      { fecha: '2026-11-29', hora: 12, ventasCentimos: 4000, comprobantes: 2 },
    ],
    medios: [{ medio: 'yape' as const, montoCentimos: 2000, cobros: 1 }],
    productos: Array.from({ length: 12 }, (_, i) => ({
      productoId: `p${i}`,
      nombre: `Producto ${i}`,
      unidades: i,
      importeCentimos: i * 100,
    })),
    unidades: 7,
    anulados: { pedidos: 0, totalCentimos: 0 },
    turnos: [],
  };

  test('rellena días y horas, calcula el ticket y la variación', () => {
    const reporte = armarReporte({
      ...base,
      ventas: [
        { fecha: HOY, hora: 13, ventasCentimos: 3000, comprobantes: 1 },
        { fecha: HOY, hora: 20, ventasCentimos: 2000, comprobantes: 1 },
      ],
    });
    expect(reporte.resumen).toEqual({
      ventasCentimos: 5000,
      comprobantes: 2,
      ticketPromedioCentimos: 2500,
      unidades: 7,
    });
    expect(reporte.porDia).toEqual([
      { fecha: '2026-11-30', ventasCentimos: 0, comprobantes: 0 },
      { fecha: HOY, ventasCentimos: 5000, comprobantes: 2 },
    ]);
    expect(reporte.porHora).toHaveLength(24);
    expect(reporte.porHora[13]).toEqual({ hora: 13, ventasCentimos: 3000, comprobantes: 1 });
    expect(reporte.referencia.variaciones.ventas).toBeCloseTo(0.25);
    expect(reporte.mediosDePago.map(({ medio }) => medio)).toEqual([
      'efectivo',
      'yape',
      'plin',
      'tarjeta',
      'transferencia',
    ]);
    expect(reporte.productos).toHaveLength(10);
    expect(reporte.productos[0]?.nombre).toBe('Producto 11');
  });

  test('sin ventas de referencia no hay variación', () => {
    expect(variacion(5000, 0)).toBeNull();
    expect(variacion(0, 0)).toBeNull();
    expect(variacion(1500, 1000)).toBeCloseTo(0.5);
  });
});

describe('CSV del reporte', () => {
  test('neutraliza fórmulas y cita lo que lleva comas o comillas', () => {
    expect(celdaDeTexto('=SUMA(1;2)')).toBe("'=SUMA(1;2)");
    expect(celdaDeTexto('@hoy')).toBe("'@hoy");
    expect(celdaDeTexto('Mesa "VIP", terraza')).toBe('"Mesa ""VIP"", terraza"');
    expect(celdaDeTexto('Mesa 4')).toBe('Mesa 4');
  });

  test('una fila por comprobante con su hora local', () => {
    const csv = csvDeVentas(
      [
        {
          creadoEn: new Date('2026-12-01T18:05:00Z'),
          numero: 7,
          mesa: 'Mesa 4',
          cajero: 'Luis',
          totalCentimos: 5000,
          vueltoCentimos: 1000,
          pagos: { efectivo: 3000, yape: 2000 },
        },
      ],
      {
        medios: ['efectivo', 'yape', 'plin', 'tarjeta', 'transferencia'],
        nota: (n) => `NV-${String(n).padStart(6, '0')}`,
      },
    );
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'fecha,hora,nota,mesa,cajero,total,efectivo,yape,plin,tarjeta,transferencia,vuelto',
      '2026-12-01,13:05,NV-000007,Mesa 4,Luis,50.00,30.00,20.00,0.00,0.00,0.00,10.00',
      '',
    ]);
  });
});
