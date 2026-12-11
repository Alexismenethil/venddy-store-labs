import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import {
  desplazar,
  fechaDeHoy,
  moverDias,
  nombreDelDia,
  periodoDe,
  tituloDe,
} from '@/componentes/reportes/fechas';
import { ReportesDelNegocio } from '@/componentes/reportes/reportes-del-negocio';
import {
  consultarLectura,
  consultarReporte,
  descargarReporte,
  leerVentas,
  type ReporteDeVentas,
} from '@/lib/api-de-reportes';
import { reporteDePrueba } from '../ayuda/reportes';

jest.mock('@/lib/api-de-reportes');
jest.mock('@/componentes/personal/sesion-del-personal', () => ({
  useSesionDelPersonal: () => ({ subdominio: 'cafe-alameda', ejecutar }),
  mensajeDelPersonal: (error: Error) => error.message,
}));

const ejecutar = (peticion: (token: string) => unknown) => peticion('token-admin');
const hoy = fechaDeHoy();
const semana = periodoDe('semana', desplazar('semana', hoy, -1), hoy);

async function semanaAnterior() {
  fireEvent.click(screen.getByRole('button', { name: 'Semanal' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Período anterior' }));
  await waitFor(() =>
    expect(consultarReporte).toHaveBeenLastCalledWith('cafe-alameda', 'token-admin', semana),
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(consultarReporte)
    .mockImplementation(async (_subdominio, _token, periodo) => reporteDePrueba(periodo));
});

test('Período elegido con un toque', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' })).toBeVisible();
  expect(consultarReporte).toHaveBeenCalledWith('cafe-alameda', 'token-admin', {
    desde: hoy,
    hasta: hoy,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Semanal' }));
  const estaSemana = periodoDe('semana', hoy, hoy);
  await waitFor(() =>
    expect(consultarReporte).toHaveBeenLastCalledWith('cafe-alameda', 'token-admin', estaSemana),
  );
  expect(estaSemana.hasta).toBe(hoy);
  expect(screen.getByRole('button', { name: 'Semanal' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText(tituloDe('semana', hoy, estaSemana))).toBeVisible();
  expect(screen.getByRole('button', { name: 'Período siguiente' })).toBeDisabled();
});

test('Mes anterior con la flecha', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  fireEvent.click(screen.getByRole('button', { name: 'Mensual' }));
  fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
  const anterior = periodoDe('mes', desplazar('mes', hoy, -1), hoy);
  await waitFor(() =>
    expect(consultarReporte).toHaveBeenLastCalledWith('cafe-alameda', 'token-admin', anterior),
  );
  expect(anterior.desde.endsWith('-01')).toBe(true);
  expect(moverDias(anterior.hasta, 1)).toBe(`${hoy.slice(0, 7)}-01`);
  const siguiente = screen.getByRole('button', { name: 'Período siguiente' });
  expect(siguiente).toBeEnabled();
  fireEvent.click(siguiente);
  await waitFor(() =>
    expect(consultarReporte).toHaveBeenLastCalledWith('cafe-alameda', 'token-admin', {
      desde: `${hoy.slice(0, 7)}-01`,
      hasta: hoy,
    }),
  );
});

test('Año por meses', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  fireEvent.click(screen.getByRole('button', { name: 'Anual' }));
  await waitFor(() =>
    expect(consultarReporte).toHaveBeenLastCalledWith('cafe-alameda', 'token-admin', {
      desde: `${hoy.slice(0, 4)}-01-01`,
      hasta: hoy,
    }),
  );
  const tabla = await screen.findByRole('table', { name: 'Ventas por mes' });
  const filas = within(tabla).getAllByRole('row').slice(1);
  expect(filas).toHaveLength(Number(hoy.slice(5, 7)));
  expect(filas[0]).toHaveTextContent(`Enero ${hoy.slice(0, 4)}`);
  expect(filas[0]).toHaveTextContent('S/ 150.00');
});

test('Horas de más venta', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  await semanaAnterior();
  const horas = await screen.findByRole('region', { name: 'Horas de más venta' });
  expect(within(horas).getByRole('img', { name: /^Ventas por hora/ })).toBeInTheDocument();
  expect(within(horas).getByText(/Pico: de 13:00 a 14:00/)).toBeVisible();
  const tabla = within(horas).getByRole('table', { name: 'Ventas por hora' });
  expect(within(tabla).getByRole('row', { name: /De 13:00 a 14:00 S\/ 150\.00/ })).toBeVisible();
});

test('Medios y productos con imagen', async () => {
  const { container } = render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  const medios = screen.getByRole('region', { name: 'Medios de pago' });
  expect(
    within(medios).getByRole('img', { name: 'Medios de pago: Efectivo 60 %, Yape 40 %' }),
  ).toBeInTheDocument();
  expect(medios.querySelector('img[data-medio="yape"]')).not.toBeNull();
  expect(within(medios).getByText('40 %')).toBeVisible();
  expect(container.querySelector('img[data-medio="plin"]')).toBeNull();
  const productos = screen.getByRole('region', { name: 'Productos más vendidos' });
  expect(within(productos).getByRole('img', { name: 'Capuchino' })).toHaveAttribute(
    'src',
    expect.stringContaining('capuchino'),
  );
  expect(productos.querySelector('.reporte-barra')).toHaveStyle({ width: '100%' });
});

test('Reporte que cambia sin saltos', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  const cifra = await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  let entregar: (reporte: ReporteDeVentas) => void = () => {};
  jest.mocked(consultarReporte).mockImplementationOnce(
    () =>
      new Promise((resolver) => {
        entregar = resolver;
      }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
  const contenido = cifra.closest('[aria-busy]');
  await waitFor(() => expect(contenido).toHaveAttribute('aria-busy', 'true'));
  expect(cifra).toBeInTheDocument();
  expect(contenido).toHaveClass('opacity-55');
  const ayer = moverDias(hoy, -1);
  entregar(
    reporteDePrueba(
      { desde: ayer, hasta: ayer },
      {
        resumen: {
          ventasCentimos: 9000,
          comprobantes: 3,
          ticketPromedioCentimos: 3000,
          unidades: 4,
        },
      },
    ),
  );
  expect(await screen.findByText('S/ 90.00', { selector: '.reporte-cifra' })).toBeVisible();
  expect(contenido).toHaveAttribute('aria-busy', 'false');
});

test('Cifra comparada con la referencia', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' })).toBeVisible();
  const cifra = screen.getByText('S/ 150.00', { selector: '.reporte-cifra' }).parentElement;
  expect(cifra).toHaveTextContent('+25 %');
  expect(within(cifra as HTMLElement).getByText('vs. S/ 120.00')).toBeVisible();
});

test('Período sin referencia', async () => {
  jest.mocked(consultarReporte).mockImplementation(async (_s, _t, periodo) =>
    reporteDePrueba(periodo, {
      referencia: {
        desde: moverDias(periodo.desde, -7),
        hasta: moverDias(periodo.hasta, -7),
        ventasCentimos: 0,
        comprobantes: 0,
        ticketPromedioCentimos: 0,
        variaciones: { ventas: null, comprobantes: null, ticketPromedio: null },
      },
    }),
  );
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(await screen.findByText(/No hubo ventas para comparar/)).toBeVisible();
  expect(screen.queryByText(/^[+−]\d+\s%$/)).not.toBeInTheDocument();
});

test('Gráfico con su tabla', async () => {
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  await semanaAnterior();
  expect(
    await screen.findByRole('img', { name: 'Ventas por día, S/ 150.00 en total' }),
  ).toBeInTheDocument();
  const tabla = screen.getByRole('table', { name: 'Ventas por día' });
  const filas = within(tabla).getAllByRole('row').slice(1);
  expect(filas).toHaveLength(7);
  for (let i = 0; i < 7; i++)
    expect(filas[i]).toHaveTextContent(nombreDelDia(moverDias(semana.desde, i)));
  expect(filas[0]).toHaveTextContent('S/ 150.00');
  expect(
    screen.getByRole('button', {
      name: `${nombreDelDia(semana.desde)}: S/ 150.00, 5 comprobantes`,
    }),
  ).toHaveAttribute('tabindex', '0');
});

test('Faltante de caja resaltado', async () => {
  jest.mocked(consultarReporte).mockImplementation(async (_s, _t, periodo) =>
    reporteDePrueba(periodo, {
      turnos: [
        {
          id: 't1',
          abiertoEn: `${hoy}T13:00:00Z`,
          cerradoEn: `${hoy}T22:00:00Z`,
          fondoCentimos: 10000,
          esperadoCentimos: 19000,
          contadoCentimos: 18800,
          diferenciaCentimos: -200,
          cobros: 3,
        },
      ],
    }),
  );
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  const marca = await screen.findByText(/Faltante/);
  const fila = marca.closest('li');
  expect(fila).toHaveClass('reporte-turno-con-faltante');
  expect(fila).toHaveTextContent('Faltante −S/ 2.00');
  expect(fila).toHaveTextContent('Contado S/ 188.00');
});

test('Reporte sin ventas', async () => {
  jest.mocked(consultarReporte).mockImplementation(async (_s, _t, periodo) =>
    periodo.desde === periodo.hasta
      ? reporteDePrueba(periodo, {
          resumen: { ventasCentimos: 0, comprobantes: 0, ticketPromedioCentimos: 0, unidades: 0 },
          porHora: Array.from({ length: 24 }, (_, hora) => ({
            hora,
            ventasCentimos: 0,
            comprobantes: 0,
          })),
          mediosDePago: [],
          productos: [],
        })
      : reporteDePrueba(periodo),
  );
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  expect(await screen.findByRole('heading', { name: 'Todavía no hay ventas hoy' })).toBeVisible();
  expect(screen.queryByRole('img', { name: /^Ventas por hora/ })).not.toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Últimos 14 días' })).toBeVisible();
  expect(screen.getByRole('img', { name: /^Ventas por día/ })).toBeInTheDocument();
  const [, tendencia] = jest.mocked(consultarReporte).mock.calls.map(([, , periodo]) => periodo);
  expect(tendencia?.desde).toBe(moverDias(fechaDeHoy(), -13));
  expect(screen.getByRole('button', { name: /Descargar CSV/ })).toBeDisabled();
});

test('Descarga del reporte', async () => {
  const nombre = `ventas-cafe-alameda-${semana.desde}-${semana.hasta}.csv`;
  const archivo = new Blob(['fecha,hora'], { type: 'text/csv' });
  jest.mocked(descargarReporte).mockResolvedValue({ nombre, archivo });
  const descargados: string[] = [];
  const clic = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    descargados.push(this.download);
  });
  Object.assign(URL, {
    createObjectURL: jest.fn(() => 'blob:reporte'),
    revokeObjectURL: jest.fn(),
  });
  render(<ReportesDelNegocio nombre="Café Alameda" />);
  await screen.findByText('S/ 150.00', { selector: '.reporte-cifra' });
  await semanaAnterior();
  await screen.findByRole('img', { name: /^Ventas por día/ });
  fireEvent.click(screen.getByRole('button', { name: /Descargar CSV/ }));
  await waitFor(() => expect(descargados).toEqual([nombre]));
  expect(descargarReporte).toHaveBeenCalledWith('cafe-alameda', 'token-admin', semana);
  expect(URL.createObjectURL).toHaveBeenCalledWith(archivo);
  clic.mockRestore();
});

test('Lectura con IA en Reportes', async () => {
  jest.mocked(consultarLectura).mockResolvedValue({
    disponible: true,
    cupo: { usadas: 0, limite: 20, quedan: 20 },
  });
  jest.mocked(leerVentas).mockResolvedValue({
    lectura: {
      titular: 'Vendiste S/ 150.00 hoy.',
      hallazgos: ['Las 10:00 fueron tu mejor hora.', 'Yape lideró los cobros.'],
      sugerencia: 'Refuerza la barra a las 10:00.',
    },
    cupo: { usadas: 1, limite: 20, quedan: 19 },
  });
  render(<ReportesDelNegocio nombre="Café Alameda" />);

  const lectura = await screen.findByRole('region', { name: 'Lectura con IA' });
  expect(within(lectura).getByText('Te quedan 20 de 20 consultas a la IA hoy')).toBeVisible();
  fireEvent.click(within(lectura).getByRole('button', { name: 'Leer este período' }));

  expect(await within(lectura).findByText('Vendiste S/ 150.00 hoy.')).toBeVisible();
  expect(leerVentas).toHaveBeenCalledWith('cafe-alameda', 'token-admin', {
    desde: hoy,
    hasta: hoy,
  });
  expect(within(lectura).getAllByRole('listitem')).toHaveLength(2);
  expect(within(lectura).getByText('Refuerza la barra a las 10:00.')).toBeVisible();
  expect(within(lectura).getByText('Te quedan 19 de 20 consultas a la IA hoy')).toBeVisible();
});

test('Lectura con IA sin cupo', async () => {
  jest.mocked(consultarLectura).mockResolvedValue({
    disponible: true,
    cupo: { usadas: 20, limite: 20, quedan: 0 },
  });
  render(<ReportesDelNegocio nombre="Café Alameda" />);

  const lectura = await screen.findByRole('region', { name: 'Lectura con IA' });
  expect(within(lectura).getByText('Usaste las 20 consultas a la IA de hoy')).toBeVisible();
  expect(within(lectura).getByRole('button', { name: 'Leer este período' })).toBeDisabled();
});
