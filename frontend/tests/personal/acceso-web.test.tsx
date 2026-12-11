import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { EspacioDelPersonal } from '@/componentes/personal/espacio-del-personal';
import {
  cambiarEstacion,
  consultarSesionPersonal,
  consultarTablero,
  crearPersona,
  ErrorDeLaApi,
  iniciarSesionPersonal,
  listarAcceso,
  listarEstaciones,
  listarMesas,
  listarPersonal,
  regenerarCodigoMesa,
  type SesionDePersonal,
} from '@/lib/api';

jest.mock('@/lib/api-de-caja', () => ({
  consultarTurno: async () => null,
  consultarCuentas: async () => ({ cuentas: [] }),
}));

jest.mock('@/lib/canal-de-cocina', () => ({ abrirCanalDeCocina: () => () => {} }));
jest.mock('@/lib/api-de-reportes', () => ({
  consultarReporte: jest.fn(() => new Promise(() => {})),
}));
jest.mock('@/lib/api-de-inventario', () => ({ consultarExistencias: async () => [] }));

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarSesionPersonal: jest.fn(),
  consultarTablero: jest.fn(),
  listarEstaciones: jest.fn(),
  cambiarEstacion: jest.fn(),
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
  jest.mocked(consultarTablero).mockResolvedValue({
    ahora: '2026-11-29T19:00:00.000Z',
    estaciones: [{ id: 'cocina', nombre: 'Cocina', orden: 0, activa: true }],
    comandas: [],
  });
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

const menu = () => screen.getByRole('navigation', { name: 'Secciones del panel' });

async function irA(seccion: string) {
  await screen.findByRole('navigation', { name: 'Secciones del panel' });
  fireEvent.click(within(menu()).getByRole('button', { name: seccion }));
}

test('PIN incorrecto en la web', async () => {
  jest.mocked(iniciarSesionPersonal).mockRejectedValue(new ErrorDeLaApi(401));
  montar();
  fireEvent.click(await screen.findByRole('button', { name: /¿Quién entra\?/ }));
  fireEvent.click(screen.getByRole('option', { name: /Luis/ }));
  for (const tecla of '582941') fireEvent.click(screen.getByRole('button', { name: tecla }));
  expect(await screen.findByText('PIN incorrecto')).toBeVisible();
  expect(screen.getByText('0 de 6 dígitos')).toBeInTheDocument();
  expect(iniciarSesionPersonal).toHaveBeenCalledWith(subdominio, 'l', '582941');
});

test('Sesión perdida vuelve al ingreso', async () => {
  jest.mocked(listarMesas).mockRejectedValue(new ErrorDeLaApi(401));
  montar('sesion-revocada');
  await irA('Mesas');
  expect(await screen.findByRole('heading', { name: 'Ingreso del personal' })).toBeVisible();
  expect(sessionStorage.getItem(clave)).toBeNull();
});

test('Panel según el rol', async () => {
  const { unmount } = montar('token-admin');
  expect(await screen.findByRole('heading', { name: /, Ana$/ })).toBeVisible();
  expect(
    within(menu())
      .getAllByRole('button')
      .map((boton) => boton.textContent),
  ).toEqual([
    'Inicio',
    'Cocina',
    'Caja',
    'Carta',
    'Stock',
    'Clientes',
    'Reportes',
    'Diseño',
    'Mesas',
    'Personal',
    'Estaciones',
  ]);
  expect(within(menu()).getByRole('button', { name: 'Inicio' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  unmount();
  jest
    .mocked(consultarSesionPersonal)
    .mockResolvedValue({ ...administradora, persona: { id: 'l', nombre: 'Luis', rol: 'caja' } });
  montar('token-caja');
  expect(await screen.findByRole('heading', { name: 'Caja' })).toBeVisible();
  expect(await screen.findByRole('button', { name: 'Abrir turno' })).toBeVisible();
  const vistas = screen.getByRole('navigation', { name: 'Vistas de caja' });
  expect(
    within(vistas)
      .getAllByRole('button')
      .map((boton) => boton.textContent),
  ).toEqual(['Caja', 'Cocina']);
  expect(screen.queryByRole('navigation', { name: 'Secciones del panel' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Mesas' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reportes' })).not.toBeInTheDocument();
});

test('QR regenerado con confirmación', async () => {
  jest
    .mocked(regenerarCodigoMesa)
    .mockResolvedValue({ id: 'm4', nombre: 'Mesa 4', activa: true, token: 'nuevo' });
  montar('token-admin');
  await irA('Mesas');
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
  await irA('Personal');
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

test('Preparación entra a la cocina', async () => {
  jest.mocked(consultarSesionPersonal).mockResolvedValue({
    ...administradora,
    persona: { id: 'm', nombre: 'María', rol: 'preparacion' },
  });
  montar('token-cocina');
  expect(await screen.findByRole('heading', { name: 'Cocina' })).toBeVisible();
  expect(screen.queryByRole('navigation', { name: 'Secciones del panel' })).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Vistas de caja' })).not.toBeInTheDocument();
});

test('Sección asignada desde la web', async () => {
  const configuracion = {
    estaciones: [
      {
        id: 'c',
        nombre: 'Cocina',
        orden: 0,
        activa: true,
        principal: true,
        seccionIds: [],
        personalIds: [],
      },
      {
        id: 'b',
        nombre: 'Barra',
        orden: 1,
        activa: true,
        principal: false,
        seccionIds: ['bebidas'],
        personalIds: [],
      },
    ],
    secciones: [{ id: 'bebidas', nombre: 'Bebidas', estacionId: 'b' }],
  };
  jest.mocked(listarEstaciones).mockResolvedValue(configuracion);
  jest.mocked(cambiarEstacion).mockResolvedValue({
    estaciones: configuracion.estaciones.map((e) => ({
      ...e,
      seccionIds: e.id === 'c' ? ['bebidas'] : [],
    })),
    secciones: [{ id: 'bebidas', nombre: 'Bebidas', estacionId: 'c' }],
  });
  montar('token-admin');
  await irA('Estaciones');
  const selector = await screen.findByLabelText('Estación para Bebidas');
  fireEvent.change(selector, { target: { value: 'c' } });
  await waitFor(() =>
    expect(cambiarEstacion).toHaveBeenCalledWith(subdominio, 'token-admin', 'c', {
      seccionIds: ['bebidas'],
    }),
  );
  await waitFor(() => expect(selector).toHaveValue('c'));
  expect(within(screen.getByRole('region', { name: 'Cocina' })).getByText('Bebidas')).toBeVisible();
});
