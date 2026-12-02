import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { fechaDeHoy, moverDias } from '@/componentes/reportes/fechas';
import { ReportesDelNegocio } from '@/componentes/reportes/reportes-del-negocio';
import { consultarReporte, descargarReporte } from '@/lib/api-de-reportes';
import { reporteDePrueba } from '../ayuda/reportes';

jest.mock('@/lib/api-de-reportes');
jest.mock('@/componentes/personal/sesion-del-personal', () => ({
  useSesionDelPersonal: () => ({ subdominio: 'cafe-alameda', ejecutar }),
  mensajeDelPersonal: (error: Error) => error.message,
}));

const ejecutar = (peticion: (token: string) => unknown) => peticion('token-admin');
const hoy = fechaDeHoy();
const sinVentas = {
  resumen: { ventasCentimos: 0, comprobantes: 0, ticketPromedioCentimos: 0, unidades: 0 },
  mediosDePago: [],
  productos: [],
};

beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(consultarReporte)
    .mockImplementation(async (_subdominio, _token, periodo) => reporteDePrueba(periodo));
});

test('un error de carga se informa y se reintenta', async () => {
  jest.mocked(consultarReporte).mockRejectedValueOnce(new Error('La API no respondió.'));
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('La API no respondió.');
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' })).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Actualizar el reporte' }));
  await waitFor(() => expect(consultarReporte).toHaveBeenCalledTimes(3));
});

test('una descarga fallida se informa sin perder el reporte', async () => {
  jest.mocked(descargarReporte).mockRejectedValue(new Error('No pudimos descargar el CSV.'));
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  fireEvent.click(screen.getByRole('button', { name: /Descargar CSV/ }));
  expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos descargar el CSV.');
  expect(screen.getByText('S/ 150.00', { selector: '.reporte-cifra' })).toBeVisible();
});

test('el rango propio se revisa antes de pedirlo', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  fireEvent.click(screen.getByRole('button', { name: 'Rango' }));
  const desde = screen.getByLabelText('Desde');
  const hasta = screen.getByLabelText('Hasta');
  fireEvent.change(desde, { target: { value: hoy } });
  fireEvent.change(hasta, { target: { value: moverDias(hoy, -3) } });
  fireEvent.click(screen.getByRole('button', { name: 'Ver rango' }));
  expect(screen.getByRole('alert')).toHaveTextContent('La fecha inicial va antes de la final.');
  expect(consultarReporte).toHaveBeenCalledTimes(1);
  fireEvent.change(desde, { target: { value: moverDias(hoy, -10) } });
  fireEvent.click(screen.getByRole('button', { name: 'Ver rango' }));
  await waitFor(() =>
    expect(consultarReporte).toHaveBeenLastCalledWith('cafe-alameda', 'token-admin', {
      desde: moverDias(hoy, -10),
      hasta: moverDias(hoy, -3),
    }),
  );
  expect(await screen.findByText('Ventas de 8 días')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Diario' }));
  expect(screen.queryByLabelText('Desde')).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Período anterior' }));
  expect(await screen.findByText(/^Ventas del /)).toBeVisible();
});

test('un período sin ventas recuerda lo vendido en la referencia', async () => {
  jest
    .mocked(consultarReporte)
    .mockImplementation(async (_s, _t, periodo) => reporteDePrueba(periodo, sinVentas));
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(await screen.findByText(/El día de referencia \(.+\) vendió/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
  expect(await screen.findByRole('heading', { name: 'No hubo ventas ese día' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Semanal' }));
  fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
  expect(
    await screen.findByRole('heading', { name: 'No hubo ventas en este período' }),
  ).toBeVisible();
  expect(screen.getByText(/El período anterior \(.+\) vendió/)).toBeVisible();
});

test('los pedidos anulados se informan junto a la cifra', async () => {
  jest
    .mocked(consultarReporte)
    .mockImplementation(async (_s, _t, periodo) =>
      reporteDePrueba(periodo, { anulados: { pedidos: 2, totalCentimos: 2400 } }),
    );
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(
    await screen.findByText('2 pedidos anulados por S/ 24.00, fuera de las ventas.'),
  ).toBeVisible();
});
