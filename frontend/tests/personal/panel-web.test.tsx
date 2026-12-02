import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { saludo } from '@/componentes/inicio/inicio-del-negocio';
import { EspacioDelPersonal } from '@/componentes/personal/espacio-del-personal';
import {
  type ComandaDeCocina,
  consultarSesionPersonal,
  consultarTablero,
  listarAcceso,
  listarMesas,
  type SesionDePersonal,
} from '@/lib/api';
import { consultarTurno } from '@/lib/api-de-caja';
import { listarClientes } from '@/lib/api-de-clientes';
import { consultarExistencias } from '@/lib/api-de-inventario';
import { consultarReporte } from '@/lib/api-de-reportes';
import { reporteDePrueba } from '../ayuda/reportes';

jest.mock('@/lib/api-de-caja', () => ({
  consultarTurno: jest.fn(),
  consultarCuentas: async () => ({ cuentas: [] }),
}));
jest.mock('@/lib/canal-de-cocina', () => ({ abrirCanalDeCocina: () => () => {} }));
jest.mock('@/lib/api-de-reportes', () => ({ consultarReporte: jest.fn() }));
jest.mock('@/lib/api-de-inventario', () => ({ consultarExistencias: jest.fn() }));
jest.mock('@/lib/api-de-clientes', () => ({ listarClientes: jest.fn() }));
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarSesionPersonal: jest.fn(),
  consultarTablero: jest.fn(),
  listarAcceso: jest.fn(),
  listarMesas: jest.fn(),
}));

const subdominio = 'dulce-portal';
const sesion = (nombre: string, rol: SesionDePersonal['persona']['rol']): SesionDePersonal => ({
  persona: { id: nombre.toLowerCase(), nombre, rol },
  venceEn: '2099-01-01T00:00:00Z',
});
const comanda = (pedidoId: string, estadoPedido: ComandaDeCocina['estadoPedido']) => ({
  id: `c-${pedidoId}`,
  pedidoId,
  estacionId: 'cocina',
  numero: 3,
  mesa: 'Mesa 4',
  cliente: 'Valeria',
  consumo: 'mesa' as const,
  estado: 'pendiente' as const,
  estadoPedido,
  creadaEn: new Date().toISOString(),
  vistaEn: null,
  listaEn: null,
  faltan: [],
  lineas: [],
});

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, '', '/personal');
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    },
  });
  jest.mocked(consultarSesionPersonal).mockResolvedValue(sesion('Ana', 'administrador'));
  jest.mocked(consultarTablero).mockResolvedValue({
    ahora: new Date().toISOString(),
    estaciones: [{ id: 'cocina', nombre: 'Cocina', orden: 0, activa: true }],
    comandas: [],
  });
  jest.mocked(consultarTurno).mockResolvedValue(null);
  jest.mocked(consultarExistencias).mockResolvedValue([]);
  jest.mocked(listarMesas).mockResolvedValue([]);
  jest.mocked(listarClientes).mockResolvedValue({
    resumen: { total: 0, nuevos: 0, frecuentes: 0 },
    destacados: [],
    clientes: [],
    pagina: { numero: 1, tamano: 20, total: 0, paginas: 0 },
  });
  jest
    .mocked(consultarReporte)
    .mockImplementation(async (_s, _t, periodo) => reporteDePrueba(periodo));
});

function montar(token?: string) {
  if (token) sessionStorage.setItem(`venddy:sesion:${subdominio}`, JSON.stringify(token));
  return render(<EspacioDelPersonal nombre="Dulce Portal" subdominio={subdominio} />);
}

const menu = () => screen.getByRole('navigation', { name: 'Secciones del panel' });

test('Selector del personal con búsqueda', async () => {
  jest
    .mocked(listarAcceso)
    .mockResolvedValue(
      [
        'Ana',
        'Camila',
        'Diego',
        'Jorge',
        'Luis',
        'María',
        'Marta',
        'Pedro',
        'Raúl',
        'Rosa',
        'Sofía',
        'Tamara',
      ].map((nombre) => ({ id: nombre.toLowerCase(), nombre })),
    );
  montar();
  fireEvent.click(await screen.findByRole('button', { name: /¿Quién entra\?/ }));
  const busqueda = screen.getByRole('combobox');
  fireEvent.change(busqueda, { target: { value: 'ma' } });
  expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([
    'MMaría',
    'MMarta',
    'TTamara',
  ]);
  fireEvent.keyDown(busqueda, { key: 'ArrowDown' });
  fireEvent.keyDown(busqueda, { key: 'ArrowDown' });
  fireEvent.keyDown(busqueda, { key: 'ArrowUp' });
  expect(busqueda).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-1$/));
  fireEvent.keyDown(busqueda, { key: 'Enter' });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /¿Quién entra\? Marta/ })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: /¿Quién entra\?/ }));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'zz' } });
  expect(screen.getByText('Nadie con «zz».')).toBeVisible();
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

test('Última persona recordada', async () => {
  localStorage.setItem(`venddy:personal:${subdominio}`, JSON.stringify('luis'));
  jest.mocked(listarAcceso).mockResolvedValue([
    { id: 'ana', nombre: 'Ana' },
    { id: 'luis', nombre: 'Luis' },
  ]);
  montar();
  expect(await screen.findByRole('button', { name: /¿Quién entra\? Luis/ })).toBeVisible();
  expect(screen.getByRole('button', { name: '1' })).toBeEnabled();
});

test('Caja también ve la cocina', async () => {
  jest.mocked(consultarSesionPersonal).mockResolvedValue(sesion('Luis', 'caja'));
  montar('token-caja');
  const vistas = await screen.findByRole('navigation', { name: 'Vistas de caja' });
  fireEvent.click(within(vistas).getByRole('button', { name: 'Cocina' }));
  expect(await screen.findByRole('heading', { name: 'Cocina' })).toBeVisible();
  await waitFor(() => expect(consultarTablero).toHaveBeenCalledWith(subdominio, 'token-caja'));
  expect(window.location.search).toBe('?seccion=cocina');
  const ahora = screen.getByRole('navigation', { name: 'Vistas de caja' });
  expect(within(ahora).getByRole('button', { name: 'Cocina' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('Menú lateral del administrador', async () => {
  montar('token-admin');
  await screen.findByRole('navigation', { name: 'Secciones del panel' });
  fireEvent.click(within(menu()).getByRole('button', { name: 'Clientes' }));
  expect(await screen.findByRole('heading', { name: 'Clientes' })).toBeVisible();
  expect(within(menu()).getByRole('button', { name: 'Clientes' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(window.location.search).toBe('?seccion=clientes');
});

test('Barra inferior en el teléfono', async () => {
  montar('token-admin');
  const barra = await screen.findByRole('navigation', { name: 'Secciones principales' });
  expect(
    within(barra)
      .getAllByRole('button')
      .map(({ textContent }) => textContent),
  ).toEqual(['Inicio', 'Carta', 'Reportes', 'Más']);
  fireEvent.click(within(barra).getByRole('button', { name: 'Más' }));
  const hoja = screen.getByRole('dialog', { name: 'Todo el panel' });
  fireEvent.click(within(hoja).getByRole('button', { name: 'Mesas' }));
  expect(screen.queryByRole('dialog', { name: 'Todo el panel' })).not.toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Mesas' })).toBeVisible();
  expect(within(barra).getByRole('button', { name: 'Más' })).toHaveFocus();
});

test('Sección conservada al recargar', async () => {
  window.history.replaceState(null, '', '/personal?seccion=stock');
  montar('token-admin');
  expect(await screen.findByRole('heading', { name: 'Stock' })).toBeVisible();
  expect(within(menu()).getByRole('button', { name: 'Stock' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('Inicio con el día del negocio', async () => {
  jest.mocked(consultarTablero).mockResolvedValue({
    ahora: new Date().toISOString(),
    estaciones: [{ id: 'cocina', nombre: 'Cocina', orden: 0, activa: true }],
    comandas: [
      comanda('p1', 'en_preparacion'),
      comanda('p2', 'en_preparacion'),
      comanda('p3', 'listo'),
    ],
  });
  jest.mocked(consultarTurno).mockResolvedValue({
    id: 'turno',
    aperturaPorId: 'luis',
    abiertoEn: new Date().toISOString(),
    fondoCentimos: 10000,
    cobros: 5,
    totalCobradoCentimos: 15000,
    ingresosCentimos: 0,
    retirosCentimos: 0,
    efectivoEsperadoCentimos: 19000,
    totalesPorMedio: { efectivo: 9000, yape: 6000, plin: 0, tarjeta: 0, transferencia: 0 },
  });
  jest.mocked(consultarExistencias).mockResolvedValue([
    {
      id: 'e1',
      productoId: 'copa',
      toppingId: null,
      tipo: 'producto',
      nombre: 'Copa Oreo',
      foto: null,
      cantidad: 2,
    },
    {
      id: 'e2',
      productoId: 'torta',
      toppingId: null,
      tipo: 'producto',
      nombre: 'Torta',
      foto: null,
      cantidad: 40,
    },
    {
      id: 'e3',
      productoId: null,
      toppingId: 'fudge',
      tipo: 'topping',
      nombre: 'Fudge',
      foto: null,
      cantidad: 0,
    },
  ]);
  montar('token-admin');
  const ventas = await screen.findByRole('article', { name: 'Ventas de hoy' });
  expect(await within(ventas).findByText('S/ 150.00')).toBeVisible();
  expect(within(ventas).getByText('+25 %')).toBeVisible();
  const pedidos = screen.getByRole('article', { name: 'Pedidos en curso' });
  expect(await within(pedidos).findByText('En preparación')).toBeVisible();
  expect(within(pedidos).getByText('2')).toBeVisible();
  expect(await screen.findByRole('img', { name: /^Ventas por día/ })).toBeInTheDocument();
  const caja = screen.getByRole('article', { name: 'Caja' });
  expect(await within(caja).findByText(/Abierta desde las/)).toBeVisible();
  const stock = screen.getByRole('article', { name: 'Stock bajo' });
  expect(await within(stock).findByText('Copa Oreo')).toBeVisible();
  expect(within(stock).getByText('2 unidades')).toBeVisible();
  expect(within(stock).getByText('Agotado')).toBeVisible();
  expect(within(stock).queryByText('Torta')).not.toBeInTheDocument();
  fireEvent.click(within(stock).getByRole('button', { name: /Ver stock/ }));
  expect(await screen.findByRole('heading', { name: 'Stock' })).toBeVisible();
});

test('Inicio con indicadores y gráficos', async () => {
  jest.mocked(listarClientes).mockResolvedValue({
    resumen: { total: 24, nuevos: 3, frecuentes: 7 },
    destacados: [],
    clientes: [],
    pagina: { numero: 1, tamano: 1, total: 24, paginas: 24 },
  });
  montar('token-admin');
  const indicadores = ['Ventas de hoy', 'Pedidos de hoy', 'Ticket promedio', 'Clientes'];
  for (const nombre of indicadores)
    expect(await screen.findByRole('article', { name: nombre })).toBeVisible();
  expect(
    await within(screen.getByRole('article', { name: 'Ticket promedio' })).findByText('+25 %'),
  ).toBeVisible();
  expect(within(screen.getByRole('article', { name: 'Clientes' })).getByText('24')).toBeVisible();
  const horas = await screen.findByRole('article', { name: 'Horas pico' });
  expect(within(horas).getByRole('img', { name: /^Ventas por hora/ })).toBeInTheDocument();
  const medios = screen.getByRole('region', { name: 'Medios de pago' });
  expect(medios.querySelector('img[data-medio="yape"]')).not.toBeNull();
  expect(screen.getByRole('img', { name: 'Capuchino' })).toBeVisible();
});

test('Inicio sin ventas todavía', async () => {
  jest.mocked(consultarReporte).mockImplementation(async (_s, _t, periodo) =>
    periodo.desde === periodo.hasta
      ? reporteDePrueba(periodo, {
          resumen: { ventasCentimos: 0, comprobantes: 0, ticketPromedioCentimos: 0, unidades: 0 },
        })
      : reporteDePrueba(periodo),
  );
  montar('token-admin');
  expect(await screen.findByText('Todavía no hay ventas hoy')).toBeVisible();
  expect(
    screen.getByText(/El mismo día de la semana pasada se vendieron S\/ 120\.00/),
  ).toBeVisible();
  expect(await screen.findByRole('img', { name: /^Ventas por día/ })).toBeInTheDocument();
  expect(await screen.findByText('Nada en cola por ahora.')).toBeVisible();
  expect(await screen.findByText('La caja está cerrada')).toBeVisible();
  expect(await screen.findByText('Todo lo controlado tiene stock.')).toBeVisible();
});

test('cada bloque de Inicio se puede reintentar y saluda según la hora', async () => {
  jest.mocked(consultarExistencias).mockRejectedValueOnce(new Error('caída'));
  montar('token-admin');
  const stock = await screen.findByRole('article', { name: 'Stock bajo' });
  fireEvent.click(await within(stock).findByRole('button', { name: 'Reintentar' }));
  expect(await within(stock).findByText('Todo lo controlado tiene stock.')).toBeVisible();
  expect(saludo(new Date('2026-12-01T13:00:00.000Z'))).toBe('Buenos días');
  expect(saludo(new Date('2026-12-01T20:00:00.000Z'))).toBe('Buenas tardes');
  expect(saludo(new Date('2026-12-02T02:00:00.000Z'))).toBe('Buenas noches');
});
