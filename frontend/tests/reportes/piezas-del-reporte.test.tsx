import { fireEvent, render, screen, within } from '@testing-library/react';
import { CajaDelPeriodo } from '@/componentes/reportes/caja-del-periodo';
import {
  desplazar,
  diasDe,
  moverDias,
  nombreCorto,
  periodoDe,
  puedeAvanzar,
  revisarRango,
  tituloDe,
} from '@/componentes/reportes/fechas';
import {
  cifraCorta,
  horaPico,
  marcasDelEje,
  porcentaje,
  solesCortos,
} from '@/componentes/reportes/formato';
import { Indicadores } from '@/componentes/reportes/indicadores';
import { MediosDePago } from '@/componentes/reportes/medios-de-pago';
import { Variacion } from '@/componentes/reportes/piezas';
import { ProductosVendidos } from '@/componentes/reportes/productos-vendidos';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { reporteDePrueba } from '../ayuda/reportes';

type Turno = ReporteDeVentas['turnos'][number];

function turno(dia: number, cambios: Partial<Turno> = {}): Turno {
  const fecha = moverDias('2026-11-20', dia);
  return {
    id: `t${dia}`,
    abiertoEn: `${fecha}T13:00:00Z`,
    cerradoEn: `${fecha}T22:00:00Z`,
    fondoCentimos: 10000,
    esperadoCentimos: 30000,
    contadoCentimos: 30000,
    diferenciaCentimos: 0,
    cobros: 12,
    ...cambios,
  };
}

test('formatea cifras, porcentajes y marcas del eje', () => {
  expect([95_000, 150_000, 1_250_000, 100_000_000].map(cifraCorta)).toEqual([
    '950',
    '1.5 mil',
    '13 mil',
    '1 M',
  ]);
  expect(solesCortos(440_000)).toBe('S/ 4.4 mil');
  expect([0.25, -0.083, 0.001].map(porcentaje)).toEqual(['+25 %', '−8 %', '0 %']);
  expect(marcasDelEje(0)).toEqual([0]);
  expect(marcasDelEje(50)).toEqual([0, 100]);
  expect(marcasDelEje(84_000)).toEqual([0, 50_000, 100_000]);
  expect(horaPico([{ hora: 9, ventasCentimos: 0 }])).toBeNull();
  expect(soles(12_345_600)).toBe('S/ 123,456.00');
  expect(soles(-200)).toBe('−S/ 2.00');
});

test('arma los períodos de cada escala y revisa el rango propio', () => {
  const hoy = '2026-12-03';
  expect(periodoDe('semana', hoy, hoy)).toEqual({ desde: '2026-11-30', hasta: hoy });
  expect(periodoDe('mes', '2026-11-14', hoy)).toEqual({ desde: '2026-11-01', hasta: '2026-11-30' });
  expect(periodoDe('anio', hoy, hoy)).toEqual({ desde: '2026-01-01', hasta: hoy });
  expect(desplazar('mes', '2026-01-20', -1)).toBe('2025-12-01');
  expect(desplazar('semana', hoy, -1)).toBe('2026-11-23');
  expect(puedeAvanzar('dia', hoy, hoy)).toBe(false);
  expect(puedeAvanzar('mes', '2026-11-01', hoy)).toBe(true);
  expect(tituloDe('semana', hoy, periodoDe('semana', hoy, hoy))).toBe('Semana del 30 nov al 6 dic');
  expect(tituloDe('mes', hoy, periodoDe('mes', hoy, hoy))).toBe('Diciembre 2026');
  expect(diasDe({ desde: '2026-11-01', hasta: '2026-11-30' })).toBe(30);
  expect(revisarRango({ desde: '', hasta: '2026-11-30' }, '2026-12-01')).toBe(
    'Elige las dos fechas.',
  );
  expect(revisarRango({ desde: '2026-11-30', hasta: '2026-12-02' }, '2026-12-01')).toBe(
    'El reporte llega hasta hoy.',
  );
  expect(revisarRango({ desde: '2025-11-30', hasta: '2026-12-01' }, '2026-12-01')).toBe(
    'Elige un rango de hasta un año.',
  );
  expect(revisarRango({ desde: '2026-11-01', hasta: '2026-11-30' }, '2026-12-01')).toBeNull();
  expect(nombreCorto({ desde: '2026-11-17', hasta: '2026-11-23' })).toBe('17 nov – 23 nov');
});

test('la variación dice si sube, baja o se mantiene, con su signo', () => {
  const { rerender } = render(<Variacion valor={-0.1} detalle="vs. S/ 50.00" />);
  expect(screen.getByText('−10 %')).toHaveClass('reporte-baja');
  rerender(<Variacion valor={0} detalle="vs. S/ 50.00" />);
  expect(screen.getByText('0 %')).toHaveClass('bg-fondo');
  rerender(<Variacion valor={null} detalle="Sin referencia" />);
  expect(screen.getByText('Sin referencia')).toBeVisible();
});

test('la caja resume los turnos y muestra los recientes primero', () => {
  render(
    <CajaDelPeriodo
      turnos={[
        turno(0, { diferenciaCentimos: -200, contadoCentimos: 29800 }),
        turno(1, { diferenciaCentimos: 100, contadoCentimos: 30100 }),
        ...[2, 3, 4, 5, 6, 7].map((dia) => turno(dia)),
        turno(8, {
          cerradoEn: null,
          esperadoCentimos: null,
          contadoCentimos: null,
          diferenciaCentimos: null,
          cobros: 1,
        }),
      ]}
    />,
  );
  expect(screen.getByText('9 turnos · 6 cuadran · 1 con faltante (−S/ 2.00)')).toBeVisible();
  const filas = () => within(screen.getByRole('list')).getAllByRole('listitem');
  expect(filas()).toHaveLength(7);
  expect(filas()[0]).toHaveTextContent('Abierto');
  expect(filas()[0]).toHaveTextContent('1 cobro');
  fireEvent.click(screen.getByRole('button', { name: 'Ver los 9 turnos' }));
  expect(filas()).toHaveLength(9);
  expect(filas()[7]).toHaveTextContent('Sobrante +S/ 1.00');
  expect(filas()[8]).toHaveTextContent('Faltante −S/ 2.00');
  expect(screen.getAllByText('Cuadra')).toHaveLength(6);
  fireEvent.click(screen.getByRole('button', { name: 'Ver solo los recientes' }));
  expect(filas()).toHaveLength(7);
});

test('la caja sin turnos lo dice', () => {
  render(<CajaDelPeriodo turnos={[]} />);
  expect(screen.getByText('No se abrió la caja en estas fechas.')).toBeVisible();
});

test('indicadores, medios y productos sin referencia ni ventas por hora', () => {
  const reporte = reporteDePrueba(
    { desde: '2026-11-30', hasta: '2026-11-30' },
    {
      porHora: Array.from({ length: 24 }, (_, hora) => ({
        hora,
        ventasCentimos: 0,
        comprobantes: 0,
      })),
      referencia: {
        desde: '2026-11-23',
        hasta: '2026-11-23',
        ventasCentimos: 0,
        comprobantes: 0,
        ticketPromedioCentimos: 0,
        variaciones: { ventas: null, comprobantes: null, ticketPromedio: null },
      },
      mediosDePago: [{ medio: 'yape', montoCentimos: 1500, cobros: 1 }],
      productos: [
        { productoId: 'p1', nombre: 'Capuchino', unidades: 1, importeCentimos: 1500, foto: null },
      ],
    },
  );
  render(
    <>
      <Indicadores reporte={reporte} />
      <MediosDePago medios={reporte.mediosDePago} />
      <ProductosVendidos productos={reporte.productos} />
      <ProductosVendidos productos={[]} />
    </>,
  );
  expect(screen.getAllByText('Sin referencia')).toHaveLength(2);
  expect(screen.getByText('—')).toBeVisible();
  expect(screen.getByText('Sin ventas')).toBeVisible();
  expect(screen.getByText('1 cobro')).toBeVisible();
  expect(screen.getByText('1 unidad')).toBeVisible();
});
