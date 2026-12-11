import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PaginaDePlataforma from '@/app/plataforma/page';
import { ErrorDeLaApi } from '@/lib/api';
import {
  consultarAsistenteDelOperador,
  consultarSesionDeOperador,
  crearNegocio,
  listarNegocios,
  proponerNegocio,
} from '@/lib/api-de-plataforma';

jest.mock('@/lib/api-de-plataforma', () => ({
  ...jest.requireActual('@/lib/api-de-plataforma'),
  consultarSesionDeOperador: jest.fn(),
  listarNegocios: jest.fn(),
  crearNegocio: jest.fn(),
  consultarAsistenteDelOperador: jest.fn(),
  proponerNegocio: jest.fn(),
}));

const TOKEN = 'p'.repeat(43);
const copiar = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.setItem('venddy:plataforma', JSON.stringify(TOKEN));
  jest.mocked(consultarSesionDeOperador).mockResolvedValue({
    operador: { nombre: 'Lucía Paredes', correo: 'lucia@venddy.test' },
    venceEn: '2026-12-12T12:00:00Z',
  });
  jest.mocked(listarNegocios).mockResolvedValue({
    resumen: { activos: 0, porCobrar: 0, suspendidos: 0 },
    negocios: [],
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: copiar },
  });
});

afterEach(() => {
  sessionStorage.clear();
  Reflect.deleteProperty(navigator, 'clipboard');
});

async function abrir() {
  render(<PaginaDePlataforma />);
  fireEvent.click(await screen.findByRole('button', { name: 'Nuevo negocio' }));
  return within(await screen.findByRole('dialog', { name: 'Nuevo negocio' }));
}

function completar(hoja: ReturnType<typeof within>) {
  fireEvent.change(hoja.getByLabelText('Nombre del negocio'), { target: { value: 'La Esquina' } });
  fireEvent.click(hoja.getByRole('radio', { name: 'Restaurante' }));
  fireEvent.change(hoja.getByLabelText('Nombre de la persona administradora'), {
    target: { value: 'Rosa' },
  });
  const campo = hoja.getByLabelText('PIN inicial') as HTMLInputElement;
  return campo.value;
}

test('Subdominio sugerido desde el nombre', async () => {
  const hoja = await abrir();
  const nombre = hoja.getByLabelText('Nombre del negocio');
  const subdominio = hoja.getByLabelText('Subdominio');

  fireEvent.change(nombre, { target: { value: 'Café Ñandú & Té' } });
  expect(subdominio).toHaveValue('cafe-nandu-te');
  fireEvent.change(subdominio, { target: { value: 'otro-negocio' } });
  fireEvent.change(nombre, { target: { value: 'Cafetería distinta' } });
  expect(subdominio).toHaveValue('otro-negocio');
});

test('Alta de un negocio en la web', async () => {
  jest.mocked(crearNegocio).mockResolvedValue({
    negocio: {
      id: 'n1',
      nombre: 'La Esquina',
      subdominio: 'la-esquina',
      tipo: 'restaurante',
      estado: 'activo',
      pagadoHasta: '2027-01-11',
      correoDelDueno: null,
      creadoEn: '2026-12-11T12:00:00Z',
      vigencia: 'al-dia',
    },
    administrador: { id: 'p1', nombre: 'Rosa', rol: 'administrador' },
  });
  const formulario = await abrir();
  const pin = completar(formulario);
  expect(pin).toMatch(/^\d{6}$/);
  expect(pin).not.toMatch(/^(\d)\1{5}$/);
  expect('0123456789').not.toContain(pin);
  expect('9876543210').not.toContain(pin);
  fireEvent.click(formulario.getByRole('button', { name: 'Crear negocio' }));

  const entrega = within(await screen.findByRole('dialog', { name: 'Datos para el dueño' }));
  expect(crearNegocio).toHaveBeenCalledWith(TOKEN, {
    nombre: 'La Esquina',
    subdominio: 'la-esquina',
    tipo: 'restaurante',
    administrador: { nombre: 'Rosa', pin },
  });
  const url = 'http://la-esquina.localhost/personal';
  expect(entrega.getByRole('link')).toHaveAttribute('href', url);
  expect(entrega.getByText('Rosa')).toBeVisible();
  expect(entrega.getByText(pin)).toBeVisible();
  fireEvent.click(entrega.getByRole('button', { name: 'Copiar datos' }));
  await waitFor(() => expect(copiar).toHaveBeenCalledWith(expect.stringContaining(url)));
  expect(copiar).toHaveBeenCalledWith(expect.stringContaining(pin));
});

test('Subdominio ocupado en la web', async () => {
  jest.mocked(crearNegocio).mockRejectedValue(new ErrorDeLaApi(409));
  const hoja = await abrir();
  completar(hoja);
  fireEvent.click(hoja.getByRole('button', { name: 'Crear negocio' }));

  expect(await hoja.findByText('Ese subdominio ya está en uso.')).toBeVisible();
  expect(hoja.getByLabelText('Subdominio')).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('dialog', { name: 'Nuevo negocio' })).toBeVisible();
});

test('Alta del operador con IA', async () => {
  const carta = {
    paleta: 'oceano' as const,
    secciones: [
      {
        nombre: 'Cafés',
        productos: [
          { nombre: 'Espresso', tamanos: [{ nombre: 'Taza', precioCentimos: 700 }] },
          { nombre: 'Capuchino', tamanos: [{ nombre: '8 oz', precioCentimos: 900 }] },
        ],
      },
    ],
  };
  jest.mocked(consultarAsistenteDelOperador).mockResolvedValue({
    disponible: true,
    cupo: { usadas: 0, limite: 50, quedan: 50 },
  });
  jest.mocked(proponerNegocio).mockResolvedValue({
    propuesta: { nombre: 'Café Aurora', subdominio: 'cafe-aurora', tipo: 'cafeteria', ...carta },
    cupo: { usadas: 1, limite: 50, quedan: 49 },
  });
  jest.mocked(crearNegocio).mockRejectedValue(new ErrorDeLaApi(409));
  const hoja = await abrir();

  fireEvent.change(await hoja.findByLabelText('Llenar con IA'), {
    target: { value: 'Cafetería de especialidad en Barranco' },
  });
  expect(hoja.getByText('Te quedan 50 de 50 consultas a la IA hoy')).toBeVisible();
  fireEvent.click(hoja.getByRole('button', { name: 'Proponer' }));

  expect(await hoja.findByText('Cafés · 2 productos')).toBeVisible();
  expect(proponerNegocio).toHaveBeenCalledWith(TOKEN, 'Cafetería de especialidad en Barranco');
  expect(hoja.getByLabelText('Nombre del negocio')).toHaveValue('Café Aurora');
  expect(hoja.getByLabelText('Subdominio')).toHaveValue('cafe-aurora');
  expect(hoja.getByRole('radio', { name: 'Cafetería' })).toBeChecked();
  fireEvent.change(hoja.getByLabelText('Nombre de la persona administradora'), {
    target: { value: 'Rosa' },
  });
  fireEvent.click(hoja.getByRole('button', { name: 'Crear negocio' }));

  await waitFor(() =>
    expect(crearNegocio).toHaveBeenCalledWith(TOKEN, expect.objectContaining({ carta })),
  );
  fireEvent.click(hoja.getByRole('button', { name: 'Quitar carta' }));
  expect(hoja.getByRole('button', { name: 'Proponer' })).toBeVisible();
});
