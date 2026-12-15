import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PaginaDeAlta from '@/app/crear/page';
import { consultarPaletas } from '@/lib/api';
import { consultarAltaPropia, crearNegocioPropio, proponerNegocioPropio } from '@/lib/api-de-altas';
import { credencialDePrueba } from '@/lib/api-de-clientes';
import { consultarAccesoDePlataforma } from '@/lib/api-de-plataforma';
import { ErrorDeLaApi } from '@/lib/cliente-http';
import { paletas } from '../ayuda/temas';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarPaletas: jest.fn(),
}));
jest.mock('@/lib/api-de-altas', () => ({
  ...jest.requireActual('@/lib/api-de-altas'),
  consultarAltaPropia: jest.fn(),
  proponerNegocioPropio: jest.fn(),
  crearNegocioPropio: jest.fn(),
}));
jest.mock('@/lib/api-de-plataforma', () => ({
  ...jest.requireActual('@/lib/api-de-plataforma'),
  consultarAccesoDePlataforma: jest.fn(),
}));

const CREDENCIAL = credencialDePrueba('sofia@venddy.test', 'Sofía Rojas');
const CUPO = { usadas: 0, limite: 5, quedan: 5 };
const PROPUESTA = {
  nombre: 'Café Aurora',
  subdominio: 'cafe-aurora',
  tipo: 'cafeteria' as const,
  paleta: 'oceano' as const,
  secciones: [
    {
      nombre: 'Cafés',
      productos: [{ nombre: 'Espresso', tamanos: [{ nombre: 'Taza', precioCentimos: 700 }] }],
    },
  ],
};

beforeEach(() => {
  jest.resetAllMocks();
  window.history.pushState({}, '', '/crear?idea=Cafeter%C3%ADa%20en%20Barranco%20con%20postres');
  jest.mocked(consultarAccesoDePlataforma).mockResolvedValue({ proveedor: 'local' });
  jest.mocked(consultarPaletas).mockResolvedValue(paletas);
  jest
    .mocked(consultarAltaPropia)
    .mockResolvedValue({ disponible: true, cupo: CUPO, negocio: null });
});

async function entrar() {
  render(<PaginaDeAlta />);
  fireEvent.click(await screen.findByRole('button', { name: /Continuar como Sofía Rojas/ }));
  await screen.findByRole('heading', { level: 1, name: '¿Cómo es tu negocio?' });
}

test('El registro espera a que arranque la API y recupera el acceso automáticamente', async () => {
  jest.useFakeTimers();
  try {
    const consultarAcceso = jest.mocked(consultarAccesoDePlataforma);
    consultarAcceso.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(<PaginaDeAlta />);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Preparando el acceso');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(3_000);
    });
    expect(screen.getByRole('button', { name: /Continuar como Sofía Rojas/ })).toBeVisible();
    expect(consultarAcceso).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

test('El registro permite reintentar si se agota la espera', async () => {
  jest.useFakeTimers();
  try {
    const consultarAcceso = jest.mocked(consultarAccesoDePlataforma);
    consultarAcceso.mockRejectedValue(new ErrorDeLaApi(503));
    render(<PaginaDeAlta />);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(90_000);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos conectar con el registro');

    consultarAcceso.mockResolvedValue({ proveedor: 'local' });
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('button', { name: /Continuar como Sofía Rojas/ })).toBeVisible();
  } finally {
    jest.useRealTimers();
  }
});

test('Alta guiada con IA', async () => {
  jest.mocked(proponerNegocioPropio).mockResolvedValue({
    propuesta: PROPUESTA,
    cupo: { usadas: 1, limite: 5, quedan: 4 },
  });
  jest.mocked(crearNegocioPropio).mockResolvedValue({
    negocio: {
      id: 'n1',
      nombre: 'Café Aurora',
      subdominio: 'cafe-aurora',
      tipo: 'cafeteria',
      estado: 'activo',
      pagadoHasta: '2027-01-11',
      vigencia: 'al-dia',
      correoDelDueno: 'sofia@venddy.test',
      creadoEn: '2026-12-11T12:00:00Z',
    },
    administrador: { id: 'p1', nombre: 'Sofía Rojas', rol: 'administrador' },
  });
  await entrar();

  expect(screen.getByRole('textbox', { name: 'Describe tu negocio' })).toHaveValue(
    'Cafetería en Barranco con postres',
  );
  expect(screen.getByText('Te quedan 5 de 5 consultas a la IA hoy')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /Proponer con IA/ }));

  await screen.findByRole('heading', { level: 1, name: 'Así nace Café Aurora' });
  expect(proponerNegocioPropio).toHaveBeenCalledWith(
    CREDENCIAL,
    'Cafetería en Barranco con postres',
  );
  expect(consultarAltaPropia).toHaveBeenCalledWith(CREDENCIAL);
  expect(screen.getByLabelText('Nombre del negocio')).toHaveValue('Café Aurora');
  expect(screen.getByLabelText(/Dirección de tu carta/)).toHaveValue('cafe-aurora');
  expect(screen.getByLabelText('Tu nombre')).toHaveValue('Sofía Rojas');
  expect(await screen.findByText('Espresso')).toBeVisible();
  const pin = (screen.getByLabelText('Tu PIN') as HTMLInputElement).value;
  fireEvent.click(screen.getByRole('button', { name: /Crear mi negocio/ }));

  await screen.findByRole('heading', { level: 1, name: 'Café Aurora ya está en Venddy' });
  expect(crearNegocioPropio).toHaveBeenCalledWith(CREDENCIAL, {
    nombre: 'Café Aurora',
    subdominio: 'cafe-aurora',
    tipo: 'cafeteria',
    administrador: { nombre: 'Sofía Rojas', pin },
    carta: { paleta: 'oceano', secciones: PROPUESTA.secciones },
  });
  expect(screen.getByText(pin)).toBeVisible();
  expect(screen.getByRole('link', { name: /Abrir mi panel/ })).toHaveAttribute(
    'href',
    'http://cafe-aurora.localhost/personal',
  );
});

test('Cuenta que ya tiene negocio', async () => {
  jest.mocked(consultarAltaPropia).mockResolvedValue({
    disponible: true,
    cupo: CUPO,
    negocio: { nombre: 'Café Alameda', subdominio: 'cafe-alameda' },
  });
  render(<PaginaDeAlta />);
  fireEvent.click(await screen.findByRole('button', { name: /Continuar como Sofía Rojas/ }));

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Ya tienes Café Alameda' }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: /Abrir mi panel/ })).toHaveAttribute(
    'href',
    'http://cafe-alameda.localhost/personal',
  );
});

test('Cupo de la IA agotado al crear', async () => {
  jest.mocked(proponerNegocioPropio).mockRejectedValue(
    new ErrorDeLaApi(429, {
      type: 'https://venddy.store/problemas/cupo-de-ia-agotado',
      title: 'Límite alcanzado',
      status: 429,
      detail: 'Ya usaste las 5 consultas a la IA de hoy. Vuelve mañana.',
      codigo: 'cupo-de-ia-agotado',
      idSolicitud: 'x',
    }),
  );
  await entrar();
  fireEvent.click(screen.getByRole('button', { name: /Proponer con IA/ }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Ya usaste las 5 consultas a la IA de hoy. Vuelve mañana.',
  );
});

test('Alta sin IA disponible', async () => {
  jest
    .mocked(consultarAltaPropia)
    .mockResolvedValue({ disponible: false, cupo: CUPO, negocio: null });
  jest.mocked(crearNegocioPropio).mockRejectedValue(
    new ErrorDeLaApi(409, {
      type: 'https://venddy.store/problemas/alta-ya-registrada',
      title: 'Conflicto',
      status: 409,
      codigo: 'alta-ya-registrada',
      idSolicitud: 'x',
    }),
  );
  await entrar();
  expect(screen.queryByRole('textbox', { name: 'Describe tu negocio' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Continuar/ }));

  await screen.findByRole('heading', { level: 1, name: 'Los datos de tu negocio' });
  fireEvent.change(screen.getByLabelText('Nombre del negocio'), {
    target: { value: 'La Esquina' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Crear mi negocio/ }));

  await waitFor(() =>
    expect(crearNegocioPropio).toHaveBeenCalledWith(
      CREDENCIAL,
      expect.objectContaining({ nombre: 'La Esquina', subdominio: 'la-esquina' }),
    ),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Tu cuenta ya tiene un negocio en Venddy.',
  );
});
