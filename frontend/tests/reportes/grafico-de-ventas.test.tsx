import { act, fireEvent, render, screen } from '@testing-library/react';
import { moverDias, nombreDelDia } from '@/componentes/reportes/fechas';
import { GraficoDeVentas, serieDelReporte } from '@/componentes/reportes/grafico-de-ventas';
import { reporteDePrueba } from '../ayuda/reportes';

class ObservadorDePrueba {
  constructor(private readonly avisar: ResizeObserverCallback) {}
  observe() {
    this.avisar(
      [{ contentRect: { width: 640, height: 224 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
  unobserve() {}
  disconnect() {}
}

class EventoDePuntero extends MouseEvent {
  readonly pointerType: string;
  constructor(tipo: string, inicio: PointerEventInit = {}) {
    super(tipo, inicio);
    this.pointerType = inicio.pointerType ?? 'mouse';
  }
}

beforeAll(() => {
  globalThis.ResizeObserver = ObservadorDePrueba as unknown as typeof ResizeObserver;
  window.PointerEvent ??= EventoDePuntero as unknown as typeof PointerEvent;
});
afterAll(() => {
  Reflect.deleteProperty(globalThis, 'ResizeObserver');
});

const semana = { desde: '2026-11-25', hasta: '2026-12-01' };
const ventasDeLaSemana = [12000, 0, 41000, 18000, 26000, 9000, 15000];

function graficoDeLaSemana() {
  const reporte = reporteDePrueba(semana, {
    porDia: ventasDeLaSemana.map((ventasCentimos, i) => ({
      fecha: moverDias(semana.desde, i),
      ventasCentimos,
      comprobantes: ventasCentimos ? 3 : 0,
    })),
  });
  return render(<GraficoDeVentas {...serieDelReporte(reporte)} />);
}

const ficha = (contenedor: HTMLElement) => contenedor.querySelector('.reporte-ficha');
const barra = (dia: number) =>
  screen.getByRole('button', {
    name: new RegExp(`^${nombreDelDia(moverDias(semana.desde, dia))}:`),
  });

test('dibuja las barras con ventas y destaca la mejor con su monto', () => {
  const { container } = graficoDeLaSemana();
  expect(container.querySelectorAll('.columna')).toHaveLength(5);
  expect(container.querySelectorAll('.columna-destacada')).toHaveLength(1);
  expect(screen.getByText('S/ 410')).toBeInTheDocument();
  expect(screen.getByText(`Mejor día: ${nombreDelDia('2026-11-27').toLowerCase()}`)).toBeVisible();
  expect(screen.getByRole('img', { name: 'Ventas por día, S/ 1,210.00 en total' })).toBeVisible();
  expect(barra(2)).toHaveAttribute('tabindex', '0');
});

test('recorre las barras con las flechas y muestra su ficha', () => {
  const { container } = graficoDeLaSemana();
  act(() => barra(2).focus());
  expect(ficha(container)).toHaveTextContent('S/ 410.00');
  fireEvent.keyDown(barra(2), { key: 'ArrowRight' });
  expect(barra(3)).toHaveFocus();
  expect(ficha(container)).toHaveTextContent('S/ 180.00');
  fireEvent.keyDown(barra(3), { key: 'End' });
  expect(barra(6)).toHaveFocus();
  fireEvent.keyDown(barra(6), { key: 'Home' });
  expect(barra(0)).toHaveFocus();
  fireEvent.keyDown(barra(0), { key: 'ArrowLeft' });
  expect(barra(0)).toHaveFocus();
  fireEvent.keyDown(barra(0), { key: 'Enter' });
  expect(barra(0)).toHaveAttribute('tabindex', '0');
  fireEvent.keyDown(barra(0), { key: 'Escape' });
  expect(ficha(container)).toBeNull();
  fireEvent.blur(barra(0));
  expect(container.querySelector('figure')).not.toHaveAttribute('data-activa');
});

test('el puntero muestra la ficha y un toque la abre y la cierra', () => {
  const { container } = graficoDeLaSemana();
  fireEvent.pointerEnter(barra(4), { pointerType: 'mouse' });
  expect(ficha(container)).toHaveTextContent('S/ 260.00');
  fireEvent.pointerLeave(barra(4), { pointerType: 'mouse' });
  expect(ficha(container)).toBeNull();
  fireEvent.pointerEnter(barra(4), { pointerType: 'touch' });
  fireEvent.pointerDown(barra(5), { pointerType: 'mouse' });
  expect(ficha(container)).toBeNull();
  fireEvent.pointerDown(barra(5), { pointerType: 'touch' });
  expect(ficha(container)).toHaveTextContent('S/ 90.00');
  fireEvent.pointerDown(barra(5), { pointerType: 'touch' });
  expect(ficha(container)).toBeNull();
  fireEvent.pointerLeave(barra(5), { pointerType: 'touch' });
});

test('un día se muestra por hora y un mes por número de día', () => {
  const dia = reporteDePrueba({ desde: '2026-11-30', hasta: '2026-11-30' });
  const { unmount } = render(<GraficoDeVentas {...serieDelReporte(dia)} />);
  expect(screen.getByText('Pico: de 13:00 a 14:00')).toBeVisible();
  expect(screen.getByRole('table', { name: 'Ventas por hora' })).toBeInTheDocument();
  unmount();
  const mes = reporteDePrueba({ desde: '2026-11-01', hasta: '2026-11-30' });
  const serie = serieDelReporte(mes);
  expect(serie.barras.map(({ eje }) => eje).slice(0, 3)).toEqual(['1', '2', '3']);
  render(<GraficoDeVentas {...serie} />);
  expect(screen.getByRole('img', { name: /^Ventas por día/ })).toBeInTheDocument();
});
