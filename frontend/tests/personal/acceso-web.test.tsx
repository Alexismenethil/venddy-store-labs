import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { EspacioDelPersonal } from '@/componentes/personal/espacio-del-personal';
import {
  consultarSesionPersonal,
  crearPersona,
  ErrorDeLaApi,
  iniciarSesionPersonal,
  listarAcceso,
  listarMesas,
  listarPersonal,
  regenerarCodigoMesa,
  type SesionDePersonal,
} from '@/lib/api';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarSesionPersonal: jest.fn(),
  iniciarSesionPersonal: jest.fn(),
  listarAcceso: jest.fn(),
  listarMesas: jest.fn(),
  listarPersonal: jest.fn(),
  regenerarCodigoMesa: jest.fn(),
  crearPersona: jest.fn(),
}));

const subdominio = 'dulce-portal';
const clave = `venddy:sesion:${subdominio}`;
const administradora: SesionDePersonal = {
  persona: { id: 'a', nombre: 'Ana', rol: 'administrador' },
  venceEn: '2026-12-01T00:00:00Z',
};

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  jest.mocked(listarAcceso).mockResolvedValue([
    { id: 'a', nombre: 'Ana' },
    { id: 'l', nombre: 'Luis' },
  ]);
  jest.mocked(consultarSesionPersonal).mockResolvedValue(administradora);
  jest.mocked(listarMesas).mockResolvedValue([{ id: 'm4', nombre: 'Mesa 4', activa: true }]);
  jest.mocked(listarPersonal).mockResolvedValue([]);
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
});

function montar(token?: string) {
  if (token) sessionStorage.setItem(clave, JSON.stringify(token));
  return render(<EspacioDelPersonal nombre="Dulce Portal" subdominio={subdominio} />);
}

test('PIN incorrecto en la web', async () => {
  jest.mocked(iniciarSesionPersonal).mockRejectedValue(new ErrorDeLaApi(401));
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Luis' }));
  for (const tecla of '582941') fireEvent.click(screen.getByRole('button', { name: tecla }));
  expect(await screen.findByText('PIN incorrecto')).toBeVisible();
  expect(screen.getByText('0 de 6 dígitos')).toBeInTheDocument();
  expect(iniciarSesionPersonal).toHaveBeenCalledWith(subdominio, 'l', '582941');
});

test('Sesión perdida vuelve al ingreso', async () => {
  jest.mocked(listarMesas).mockRejectedValue(new ErrorDeLaApi(401));
  montar('sesion-revocada');
  expect(await screen.findByRole('heading', { name: 'Ingreso del personal' })).toBeVisible();
  expect(sessionStorage.getItem(clave)).toBeNull();
});

test('Panel según el rol', async () => {
  const { unmount } = montar('token-admin');
  expect(await screen.findByRole('button', { name: 'Mesas' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Personal' })).toBeVisible();
  unmount();
  jest
    .mocked(consultarSesionPersonal)
    .mockResolvedValue({ ...administradora, persona: { id: 'l', nombre: 'Luis', rol: 'caja' } });
  montar('token-caja');
  expect(await screen.findByRole('heading', { name: 'Caja' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Mesas' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Personal' })).not.toBeInTheDocument();
});

test('QR regenerado con confirmación', async () => {
  jest
    .mocked(regenerarCodigoMesa)
    .mockResolvedValue({ id: 'm4', nombre: 'Mesa 4', activa: true, token: 'nuevo' });
  montar('token-admin');
  const antes = await screen.findByRole('button', { name: 'Nuevo QR de Mesa 4' });
  fireEvent.click(antes);
  const aviso = screen.getByRole('dialog', { name: 'Regenerar código QR' });
  expect(within(aviso).getByText(/dejará de servir/)).toBeVisible();
  expect(regenerarCodigoMesa).not.toHaveBeenCalled();
  fireEvent.click(within(aviso).getByRole('button', { name: 'Cancelar' }));
  fireEvent.click(antes);
  fireEvent.click(screen.getByRole('button', { name: 'Generar nuevo QR' }));
  const qr = await screen.findByRole('img', { name: 'Código QR de Mesa 4' });
  expect(qr.querySelector('path')).toHaveAttribute('d', expect.stringContaining('M'));
  expect(screen.getByRole('link', { name: 'Abrir la carta de esta mesa' })).toHaveAttribute(
    'href',
    expect.stringContaining('/#mesa=nuevo'),
  );
});

test('Alta de personal en la web', async () => {
  const pedro = {
    id: 'p',
    nombre: 'Pedro',
    rol: 'preparacion' as const,
    activo: true,
    bloqueadoHasta: null,
  };
  jest.mocked(crearPersona).mockImplementation(async () => {
    jest.mocked(listarPersonal).mockResolvedValue([pedro]);
    return pedro;
  });
  montar('token-admin');
  fireEvent.click(await screen.findByRole('button', { name: 'Personal' }));
  fireEvent.click(screen.getByRole('button', { name: 'Nueva persona' }));
  const formulario = screen.getByRole('dialog', { name: 'Nueva persona' });
  fireEvent.change(within(formulario).getByLabelText('Nombre'), { target: { value: 'Pedro' } });
  fireEvent.change(within(formulario).getByLabelText('PIN', { exact: true }), {
    target: { value: '582941' },
  });
  const repetir = within(formulario).getByLabelText('Confirmar PIN');
  fireEvent.change(repetir, { target: { value: '111111' } });
  fireEvent.click(within(formulario).getByRole('button', { name: 'Guardar' }));
  expect(screen.getByText('Los PIN no coinciden.')).toBeVisible();
  expect(crearPersona).not.toHaveBeenCalled();
  fireEvent.change(repetir, { target: { value: '582941' } });
  fireEvent.click(within(formulario).getByRole('button', { name: 'Guardar' }));
  await waitFor(() =>
    expect(crearPersona).toHaveBeenCalledWith(subdominio, 'token-admin', {
      nombre: 'Pedro',
      rol: 'preparacion',
      pin: '582941',
    }),
  );
  expect(await screen.findByRole('heading', { name: 'Pedro' })).toBeVisible();
});
