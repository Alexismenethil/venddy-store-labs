import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PaginaDePlataforma from '@/app/plataforma/page';
import { mesSiguiente } from '@/componentes/plataforma/vigencia';
import {
  cambiarNegocio,
  consultarSesionDeOperador,
  listarNegocios,
  type NegocioDePlataforma,
} from '@/lib/api-de-plataforma';

jest.mock('@/lib/api-de-plataforma', () => ({
  ...jest.requireActual('@/lib/api-de-plataforma'),
  consultarSesionDeOperador: jest.fn(),
  listarNegocios: jest.fn(),
  cambiarNegocio: jest.fn(),
}));

const TOKEN = 'p'.repeat(43);
const cafe: NegocioDePlataforma = {
  id: 'cafe',
  nombre: 'Café Alameda',
  subdominio: 'cafe-alameda',
  tipo: 'cafeteria',
  estado: 'activo',
  pagadoHasta: '2026-12-05',
  vigencia: 'vencido',
  correoDelDueno: null,
  creadoEn: '2026-11-11T12:00:00Z',
};
const dulce: NegocioDePlataforma = {
  ...cafe,
  id: 'dulce',
  nombre: 'Dulce Portal',
  subdominio: 'dulce-portal',
  pagadoHasta: '2026-12-31',
  vigencia: 'al-dia',
};
const cerrado: NegocioDePlataforma = {
  ...cafe,
  id: 'cerrado',
  nombre: 'Cerrado Temporal',
  subdominio: 'cerrado-temporal',
  estado: 'suspendido',
};
const esquina: NegocioDePlataforma = {
  ...dulce,
  id: 'esquina',
  nombre: 'La Esquina',
  subdominio: 'la-esquina',
  tipo: 'restaurante',
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({ now: new Date('2026-12-12T04:30:00Z') });
  sessionStorage.setItem('venddy:plataforma', JSON.stringify(TOKEN));
  jest.mocked(consultarSesionDeOperador).mockResolvedValue({
    operador: { nombre: 'Lucía Paredes', correo: 'lucia@venddy.test' },
    venceEn: '2026-12-12T12:00:00Z',
  });
  jest.mocked(listarNegocios).mockResolvedValue({
    resumen: { activos: 2, porCobrar: 1, suspendidos: 1 },
    negocios: [cafe, dulce, cerrado],
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
});

afterEach(() => {
  jest.useRealTimers();
  sessionStorage.clear();
});

test('Negocios en la plataforma', async () => {
  render(<PaginaDePlataforma />);

  const fila = (await screen.findByRole('heading', { name: 'Café Alameda' })).closest('li');
  if (!fila) throw new Error('Falta la fila de Café Alameda.');
  expect(within(fila).getByText('Venció hace 6 días')).toBeVisible();
  expect(screen.getByText('Activos').parentElement).toHaveTextContent('Activos2');
  expect(screen.getByText('Por cobrar').parentElement).toHaveTextContent('Por cobrar1');
  expect(screen.getByText('Suspendidos').parentElement).toHaveTextContent('Suspendidos1');
  for (const negocio of [cafe, dulce, cerrado]) {
    expect(screen.getByRole('heading', { name: negocio.nombre })).toBeVisible();
  }
});

test('Negocio creado por su dueño', async () => {
  jest.mocked(listarNegocios).mockResolvedValue({
    resumen: { activos: 1, porCobrar: 0, suspendidos: 0 },
    negocios: [{ ...dulce, correoDelDueno: 'sofia@venddy.test' }],
  });
  render(<PaginaDePlataforma />);

  const fila = (await screen.findByRole('heading', { name: 'Dulce Portal' })).closest('li');
  if (!fila) throw new Error('Falta la fila de Dulce Portal.');
  expect(within(fila).getByText('Se registró solo · sofia@venddy.test')).toBeVisible();
});

test('Buscar un negocio en la plataforma', async () => {
  render(<PaginaDePlataforma />);
  await screen.findByRole('heading', { name: 'Café Alameda' });

  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar por nombre o subdominio' }), {
    target: { value: 'ALAM' },
  });

  expect(screen.getByRole('heading', { name: 'Café Alameda' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Dulce Portal' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Cerrado Temporal' })).not.toBeInTheDocument();
});

test('Mes pagado desde la plataforma', async () => {
  jest.mocked(listarNegocios).mockResolvedValue({
    resumen: { activos: 1, porCobrar: 1, suspendidos: 0 },
    negocios: [cafe],
  });
  jest
    .mocked(cambiarNegocio)
    .mockResolvedValue({ ...cafe, pagadoHasta: '2027-01-11', vigencia: 'al-dia' });
  render(<PaginaDePlataforma />);

  fireEvent.click(await screen.findByRole('button', { name: 'Registrar mes pagado' }));

  expect(await screen.findByText('Al día hasta el 11 ene')).toBeVisible();
  expect(cambiarNegocio).toHaveBeenCalledWith(TOKEN, cafe.id, { pagadoHasta: '2027-01-11' });
  expect(mesSiguiente('2027-01-31')).toBe('2027-02-28');
});

test('Suspensión confirmada en la plataforma', async () => {
  jest.mocked(listarNegocios).mockResolvedValue({
    resumen: { activos: 1, porCobrar: 0, suspendidos: 0 },
    negocios: [esquina],
  });
  jest.mocked(cambiarNegocio).mockResolvedValue({ ...esquina, estado: 'suspendido' });
  render(<PaginaDePlataforma />);

  fireEvent.click(await screen.findByRole('button', { name: 'Suspender' }));

  const aviso = await screen.findByRole('dialog', { name: 'Suspender La Esquina' });
  expect(aviso).toHaveTextContent('La carta y el panel dejarán de estar disponibles');
  expect(aviso).toHaveTextContent('el personal perderá su sesión');
  expect(cambiarNegocio).not.toHaveBeenCalled();
  fireEvent.click(within(aviso).getByRole('button', { name: 'Confirmar suspensión' }));

  expect(await screen.findByRole('button', { name: 'Reactivar' })).toBeVisible();
  expect(screen.getByText('Suspendido')).toBeVisible();
  expect(cambiarNegocio).toHaveBeenCalledWith(TOKEN, esquina.id, { estado: 'suspendido' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
