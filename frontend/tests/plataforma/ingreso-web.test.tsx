import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PaginaDePlataforma, { metadata } from '@/app/plataforma/page';
import { ErrorDeLaApi } from '@/lib/api';
import {
  consultarAccesoDePlataforma,
  consultarSesionDeOperador,
  ingresarOperador,
  listarNegocios,
} from '@/lib/api-de-plataforma';

jest.mock('@/lib/api-de-plataforma', () => ({
  ...jest.requireActual('@/lib/api-de-plataforma'),
  consultarAccesoDePlataforma: jest.fn(),
  consultarSesionDeOperador: jest.fn(),
  ingresarOperador: jest.fn(),
  listarNegocios: jest.fn(),
  cerrarSesionDeOperador: jest.fn(),
}));

const CLAVE = 'venddy:plataforma';
const TOKEN = 'p'.repeat(43);
const SESION = {
  operador: { nombre: 'Lucía Paredes', correo: 'lucia@venddy.test' },
  venceEn: '2026-12-12T04:30:00Z',
};

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  delete window.google;
  jest.mocked(consultarAccesoDePlataforma).mockResolvedValue({ proveedor: 'local' });
  jest.mocked(listarNegocios).mockResolvedValue({
    resumen: { activos: 0, porCobrar: 0, suspendidos: 0 },
    negocios: [],
  });
});

test('Ingreso a la plataforma con la cuenta de prueba', async () => {
  jest.mocked(ingresarOperador).mockResolvedValue({ ...SESION, token: TOKEN });
  jest.mocked(consultarSesionDeOperador).mockResolvedValue(SESION);
  const { unmount } = render(<PaginaDePlataforma />);

  fireEvent.click(await screen.findByRole('button', { name: 'Entrar como Lucía Paredes' }));
  expect(await screen.findByRole('heading', { name: 'Negocios' })).toBeVisible();
  expect(await screen.findByRole('region', { name: 'Lista de negocios' })).toBeVisible();
  expect(ingresarOperador).toHaveBeenCalledWith(expect.stringMatching(/^local\.[\w-]+$/));
  expect(sessionStorage.getItem(CLAVE)).toBe(JSON.stringify(TOKEN));
  expect(localStorage.getItem(CLAVE)).toBeNull();
  expect(metadata.robots).toEqual({ index: false, follow: false });

  unmount();
  render(<PaginaDePlataforma />);
  expect(await screen.findByRole('heading', { name: 'Negocios' })).toBeVisible();
  expect(await screen.findByRole('region', { name: 'Lista de negocios' })).toBeVisible();
  expect(consultarSesionDeOperador).toHaveBeenCalledWith(TOKEN);
  expect(ingresarOperador).toHaveBeenCalledTimes(1);
});

test('Cuenta sin acceso a la plataforma', async () => {
  const clienteId = 'venddy-pruebas.apps.googleusercontent.com';
  jest.mocked(consultarAccesoDePlataforma).mockResolvedValue({ proveedor: 'google', clienteId });
  jest.mocked(ingresarOperador).mockRejectedValue(new ErrorDeLaApi(403));
  const initialize = jest.fn();
  window.google = { accounts: { id: { initialize, renderButton: jest.fn() } } };
  render(<PaginaDePlataforma />);

  await waitFor(() =>
    expect(initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: clienteId })),
  );
  await act(async () =>
    initialize.mock.calls[0]?.[0].callback({ credential: 'credencial-de-google' }),
  );

  expect(ingresarOperador).toHaveBeenCalledWith('credencial-de-google');
  expect(screen.getByRole('alert')).toHaveTextContent('Tu cuenta no tiene acceso a la plataforma');
  expect(screen.queryByRole('heading', { name: 'Negocios' })).not.toBeInTheDocument();
  expect(sessionStorage.getItem(CLAVE)).toBeNull();
});

test('Sesión de plataforma vencida', async () => {
  sessionStorage.setItem(CLAVE, JSON.stringify(TOKEN));
  jest.mocked(consultarSesionDeOperador).mockRejectedValue(new ErrorDeLaApi(401));
  render(<PaginaDePlataforma />);

  expect(await screen.findByRole('button', { name: 'Entrar como Lucía Paredes' })).toBeVisible();
  expect(sessionStorage.getItem(CLAVE)).toBeNull();
});

test('Plataforma sin acceso disponible', async () => {
  jest.mocked(consultarAccesoDePlataforma).mockResolvedValue({ proveedor: null });
  render(<PaginaDePlataforma />);

  expect(await screen.findByText('El acceso a la plataforma no está disponible.')).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
