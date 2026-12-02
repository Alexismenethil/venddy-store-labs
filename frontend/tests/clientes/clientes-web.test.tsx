import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ClientesDelNegocio, ultimaVisita } from '@/componentes/clientes/clientes-del-negocio';
import { type ClienteDelNegocio, listarClientes } from '@/lib/api-de-clientes';

jest.mock('@/lib/api-de-clientes', () => ({ listarClientes: jest.fn() }));
jest.mock('@/componentes/personal/sesion-del-personal', () => ({
  useSesionDelPersonal: () => ({ subdominio: 'dulce-portal', ejecutar }),
  mensajeDelPersonal: (error: Error) => error.message,
}));

const ejecutar = (peticion: (token: string) => unknown) => peticion('token-admin');

function cliente(nombre: string, cambios: Partial<ClienteDelNegocio> = {}): ClienteDelNegocio {
  return {
    id: nombre.toLowerCase(),
    nombre,
    correo: `${nombre.toLowerCase()}@correo.test`,
    foto: null,
    registradoEn: new Date().toISOString(),
    ultimoIngresoEn: new Date().toISOString(),
    pedidos: 1,
    pedidosRecientes: 1,
    gastoCentimos: 1700,
    ultimoPedidoEn: new Date().toISOString(),
    frecuente: false,
    ...cambios,
  };
}

const valeria = cliente('Valeria', {
  pedidos: 5,
  pedidosRecientes: 4,
  gastoCentimos: 8600,
  frecuente: true,
  foto: 'https://lh3.googleusercontent.com/a/valeria',
});
const diego = cliente('Diego', { pedidos: 2, pedidosRecientes: 2, gastoCentimos: 3100 });
const carla = cliente('Carla', { ultimoPedidoEn: '2026-10-02T15:00:00.000Z' });

const pagina = (total: number, numero = 1) => ({
  numero,
  tamano: 20,
  total,
  paginas: Math.ceil(total / 20),
});

beforeEach(() => {
  jest.useRealTimers();
  jest.mocked(listarClientes).mockReset();
});

test('Clientes en el panel', async () => {
  jest.mocked(listarClientes).mockResolvedValue({
    resumen: { total: 3, nuevos: 2, frecuentes: 1 },
    destacados: [valeria, diego, carla],
    clientes: [valeria, diego, carla],
    pagina: pagina(3),
  });
  render(<ClientesDelNegocio />);
  const resumen = (await screen.findAllByRole('definition')).map(({ textContent }) => textContent);
  expect(resumen).toEqual(['3Con cuenta', '2Nuevos · 30 días', '1Frecuentes']);
  const lugares = within(
    screen.getByRole('heading', { name: /Los que más vuelven/ }).parentElement as HTMLElement,
  ).getAllByRole('listitem');
  expect(
    lugares.map((lugar) => within(lugar).getByText(/Valeria|Diego|Carla/).textContent),
  ).toEqual(['Valeria', 'Diego', 'Carla']);
  expect(lugares[0]).toHaveTextContent('4');
  expect(lugares[0]).toHaveTextContent('Frecuente');
  const lista = screen.getByRole('list', { name: 'Clientes' });
  expect(within(lista).getAllByRole('listitem')).toHaveLength(3);
  expect(within(lista).getByText('S/ 86.00')).toBeInTheDocument();
  expect(listarClientes).toHaveBeenCalledWith('dulce-portal', 'token-admin', {
    buscar: '',
    pagina: 1,
    tamano: 20,
  });
  expect(screen.queryByRole('navigation', { name: 'Páginas de clientes' })).not.toBeInTheDocument();
});

test('Buscar un cliente en el panel', async () => {
  jest.mocked(listarClientes).mockImplementation(async (_s, _t, { buscar = '' } = {}) => ({
    resumen: { total: 3, nuevos: 2, frecuentes: 1 },
    destacados: [valeria, diego],
    clientes: buscar ? [diego] : [valeria, diego, carla],
    pagina: pagina(buscar ? 1 : 3),
  }));
  render(<ClientesDelNegocio />);
  await screen.findByRole('list', { name: 'Clientes' });
  jest.useFakeTimers();
  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar un cliente' }), {
    target: { value: 'dieg' },
  });
  expect(listarClientes).toHaveBeenCalledTimes(1);
  await act(async () => {
    jest.advanceTimersByTime(400);
  });
  jest.useRealTimers();
  expect(listarClientes).toHaveBeenLastCalledWith('dulce-portal', 'token-admin', {
    buscar: 'dieg',
    pagina: 1,
    tamano: 20,
  });
  const lista = await screen.findByRole('list', { name: 'Clientes' });
  expect(await within(lista).findAllByRole('listitem')).toHaveLength(1);
  expect(within(lista).getByText('Diego')).toBeVisible();
});

test('Panel sin clientes', async () => {
  jest.mocked(listarClientes).mockResolvedValue({
    resumen: { total: 0, nuevos: 0, frecuentes: 0 },
    destacados: [],
    clientes: [],
    pagina: pagina(0),
  });
  render(<ClientesDelNegocio />);
  expect(await screen.findByText('Todavía no hay clientes con cuenta')).toBeVisible();
  expect(
    screen.getByText(/aparecen aquí cuando entran con su cuenta desde la carta/),
  ).toBeVisible();
});

test('una búsqueda sin resultados y un error se explican', async () => {
  jest
    .mocked(listarClientes)
    .mockResolvedValueOnce({
      resumen: { total: 1, nuevos: 0, frecuentes: 0 },
      destacados: [],
      clientes: [diego],
      pagina: pagina(1),
    })
    .mockResolvedValueOnce({
      resumen: { total: 1, nuevos: 0, frecuentes: 0 },
      destacados: [],
      clientes: [],
      pagina: pagina(0),
    })
    .mockRejectedValueOnce(new Error('La API no respondió.'));
  render(<ClientesDelNegocio />);
  await screen.findByRole('list', { name: 'Clientes' });
  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar un cliente' }), {
    target: { value: 'zoe' },
  });
  expect(await screen.findByText('Nadie coincide con «zoe».', {}, { timeout: 2000 })).toBeVisible();
  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar un cliente' }), {
    target: { value: 'zo' },
  });
  expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toHaveTextContent(
    'La API no respondió.',
  );
});

test('Clientes por páginas en el panel', async () => {
  const todos = Array.from({ length: 45 }, (_, i) => cliente(`Cliente ${i + 1}`));
  jest.mocked(listarClientes).mockImplementation(async (_s, _t, { pagina: numero = 1 } = {}) => ({
    resumen: { total: 45, nuevos: 5, frecuentes: 3 },
    destacados: [],
    clientes: todos.slice((numero - 1) * 20, numero * 20),
    pagina: pagina(45, numero),
  }));
  render(<ClientesDelNegocio />);
  const paginas = await screen.findByRole('navigation', { name: 'Páginas de clientes' });
  expect(paginas).toHaveTextContent('Página 1 de 3');
  expect(within(paginas).getByRole('button', { name: 'Anterior' })).toBeDisabled();
  fireEvent.click(within(paginas).getByRole('button', { name: 'Siguiente' }));
  await waitFor(() => expect(paginas).toHaveTextContent('Página 2 de 3'));
  expect(listarClientes).toHaveBeenLastCalledWith('dulce-portal', 'token-admin', {
    buscar: '',
    pagina: 2,
    tamano: 20,
  });
  expect(screen.getByText('Cliente 21')).toBeVisible();
});

test('la última visita se dice en días', () => {
  const ahora = new Date('2026-12-01T18:00:00.000Z');
  expect(ultimaVisita(null, ahora)).toBe('Sin pedidos');
  expect(ultimaVisita('2026-12-01T15:00:00.000Z', ahora)).toBe('Hoy');
  expect(ultimaVisita('2026-11-30T15:00:00.000Z', ahora)).toBe('Ayer');
  expect(ultimaVisita('2026-11-24T15:00:00.000Z', ahora)).toBe('Hace 7 días');
  expect(ultimaVisita('2026-10-02T15:00:00.000Z', ahora)).toBe('2 oct');
});
