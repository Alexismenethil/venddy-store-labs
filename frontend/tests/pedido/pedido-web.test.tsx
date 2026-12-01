import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { CuentaDelCliente } from '@/componentes/cuenta/cuenta-del-cliente';
import { BarraDelPedido } from '@/componentes/pedido/barra-del-pedido';
import { HojaDelPedido } from '@/componentes/pedido/hoja-del-pedido';
import { PedidoDeLaPestana, usePedido } from '@/componentes/pedido/pedido-de-la-pestana';
import type { LineaDeLaPestana } from '@/componentes/pedido/tipos-de-pedido';
import {
  type ConfirmacionDePedido,
  consultarPedido,
  ErrorDeLaApi,
  registrarPedido,
  verificarMesa,
} from '@/lib/api';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  verificarMesa: jest.fn(),
  registrarPedido: jest.fn(),
  consultarPedido: jest.fn(),
}));

jest.mock('@/lib/api-de-clientes', () => ({
  ...jest.requireActual('@/lib/api-de-clientes'),
  consultarAccesoDeClientes: async () => ({ proveedor: 'local' }),
  consultarSesionDeCliente: async () => ({
    cliente: valeria,
    venceEn: '2099-01-01T00:00:00.000Z',
  }),
}));

const SUBDOMINIO = 'dulce-portal';
const valeria = {
  id: 'valeria',
  nombre: 'Valeria Ríos',
  correo: 'valeria.rios@correo.test',
  foto: null,
};
const TOKEN = 'a'.repeat(43);
const copa: LineaDeLaPestana = {
  id: 'copa',
  producto: 'Copa Oreo',
  tamano: '2 sabores',
  foto: null,
  opciones: ['Fresa'],
  precioUnitarioCentimos: 1500,
  solicitud: {
    productoId: 'copa',
    tamanoId: 'mediana',
    cantidad: 2,
    saborIds: ['fresa'],
    toppingIds: [],
    nota: '',
  },
};
const crepe: LineaDeLaPestana = {
  ...copa,
  id: 'crepe',
  producto: 'Crepe',
  precioUnitarioCentimos: 1600,
  solicitud: { ...copa.solicitud, productoId: 'crepe', cantidad: 1 },
};
const recibido: ConfirmacionDePedido = {
  id: 'pedido',
  numero: 8,
  estado: 'recibido',
  mesa: 'Mesa 4',
  cliente: { nombre: 'Valeria' },
  consumo: 'mesa',
  lineas: [],
  totalCentimos: 3000,
  recibidoEn: new Date().toISOString(),
  seguimiento: 'clave-de-prueba',
};

function ContenidoDePrueba() {
  const { agregar, hojaAbierta } = usePedido();
  return (
    <>
      <button type="button" onClick={() => agregar(copa)}>
        Agregar copa
      </button>
      <button type="button" onClick={() => agregar(crepe)}>
        Agregar crepe
      </button>
      <BarraDelPedido />
      {hojaAbierta && <HojaDelPedido />}
    </>
  );
}

const montar = () =>
  render(
    <PedidoDeLaPestana subdominio={SUBDOMINIO}>
      <ContenidoDePrueba />
    </PedidoDeLaPestana>,
  );

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  jest.clearAllMocks();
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
  jest.mocked(verificarMesa).mockResolvedValue({ nombre: 'Mesa 4' });
  jest.mocked(consultarPedido).mockResolvedValue(recibido);
});
afterEach(() => jest.restoreAllMocks());

async function prepararEnvio() {
  window.history.replaceState(null, '', `/#mesa=${TOKEN}`);
  montar();
  fireEvent.click(screen.getByText('Agregar copa'));
  fireEvent.click(screen.getByText('Ver mi pedido'));
  await screen.findByText('Mesa 4');
}

function continuar(nombre = 'Valeria') {
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  const campo = screen.queryByLabelText('Tu nombre');
  if (campo) fireEvent.change(campo, { target: { value: nombre } });
}

async function enviarConNombre() {
  await prepararEnvio();
  continuar();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
}

test('Barra del pedido', () => {
  montar();
  fireEvent.click(screen.getByText('Agregar copa'));
  fireEvent.click(screen.getByText('Agregar crepe'));
  const barra = screen.getByRole('button', { name: /Ver mi pedido/ });
  expect(within(barra).getByText('3 productos')).toBeVisible();
  expect(within(barra).getByText('S/ 46.00')).toBeVisible();
});

test('Carta sin mesa', () => {
  montar();
  fireEvent.click(screen.getByText('Agregar copa'));
  fireEvent.click(screen.getByText('Ver mi pedido'));
  expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Enviar pedido' })).not.toBeInTheDocument();
  expect(screen.getByText(/Escanea el código QR de tu mesa/)).toBeVisible();
});

test('Clave nueva al cambiar el pedido', async () => {
  jest.mocked(registrarPedido).mockRejectedValue(new TypeError('Sin conexión'));
  await enviarConNombre();
  fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
  await waitFor(() => expect(registrarPedido).toHaveBeenCalledTimes(2));
  await screen.findByRole('button', { name: 'Reintentar' });
  const primera = jest.mocked(registrarPedido).mock.calls[0]?.[2];
  expect(jest.mocked(registrarPedido).mock.calls[1]?.[2]).toBe(primera);
  fireEvent.click(screen.getByRole('button', { name: 'Volver a tu pedido' }));
  fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
  continuar();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
  await waitFor(() => expect(registrarPedido).toHaveBeenCalledTimes(3));
  expect(jest.mocked(registrarPedido).mock.calls[2]?.[2]).not.toBe(primera);
});

test('Líneas rechazadas marcadas', async () => {
  jest.mocked(registrarPedido).mockRejectedValueOnce(
    new ErrorDeLaApi(422, {
      type: 'https://venddy.store/problemas/pedido-rechazado',
      title: 'Pedido rechazado',
      status: 422,
      codigo: 'pedido-rechazado',
      idSolicitud: 'prueba',
      lineas: [{ indice: 0, motivo: 'stock-insuficiente' }],
    }),
  );
  await enviarConNombre();
  expect(await screen.findByText('Sin stock suficiente')).toBeVisible();
  expect(screen.getByText('Copa Oreo')).toBeVisible();
  expect(screen.getByText('Quitar')).toBeVisible();
});

test('Estado al reconectar', async () => {
  jest.mocked(registrarPedido).mockResolvedValueOnce(recibido);
  await enviarConNombre();
  await screen.findByText('Pedido N.º 8 recibido');
  jest.mocked(consultarPedido).mockClear();
  await act(async () => window.dispatchEvent(new Event('online')));
  expect(consultarPedido).toHaveBeenCalledWith(SUBDOMINIO, recibido.id, recibido.seguimiento);
});

test('Pedido anulado en Mis pedidos', async () => {
  localStorage.setItem(`venddy:mis-pedidos:${SUBDOMINIO}`, JSON.stringify([recibido]));
  jest.mocked(consultarPedido).mockResolvedValue({ ...recibido, estado: 'anulado' });
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Mis pedidos' }));
  const vista = await screen.findByRole('region', { name: 'Mis pedidos' });
  expect(await within(vista).findByText('Anulado')).toBeVisible();
  expect(within(vista).queryByRole('progressbar')).not.toBeInTheDocument();
});

test('Nombre y consumo antes de enviar', async () => {
  jest.mocked(registrarPedido).mockResolvedValueOnce(recibido);
  await prepararEnvio();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(screen.getByRole('heading', { name: '¿A nombre de quién?' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
  expect(await screen.findByText('Escribe tu nombre con al menos dos letras.')).toBeVisible();
  expect(registrarPedido).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: '  Valeria  ' } });
  fireEvent.click(screen.getByRole('radio', { name: /Para llevar/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
  await screen.findByText('Pedido N.º 8 recibido');
  expect(registrarPedido).toHaveBeenCalledWith(
    SUBDOMINIO,
    TOKEN,
    expect.any(String),
    { cliente: { nombre: 'Valeria' }, consumo: 'llevar', lineas: [copa.solicitud] },
    undefined,
  );
  expect(localStorage.getItem(`venddy:nombre:${SUBDOMINIO}`)).toBe('"Valeria"');
});

test('Nombre recordado en el dispositivo', async () => {
  localStorage.setItem(`venddy:nombre:${SUBDOMINIO}`, JSON.stringify('Valeria'));
  await prepararEnvio();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  const nombre = screen.getByRole('region', { name: 'A nombre de' });
  expect(within(nombre).getByText('Valeria')).toBeVisible();
  fireEvent.click(within(nombre).getByRole('button', { name: /Cambiar/ }));
  expect(screen.getByLabelText('Tu nombre')).toHaveValue('Valeria');
  fireEvent.click(screen.getByRole('button', { name: 'Volver a tu pedido' }));
  expect(screen.getByRole('heading', { name: 'Tu pedido' })).toBeVisible();
});

test('Pedido enviado con la cuenta', async () => {
  localStorage.setItem(
    `venddy:cliente:${SUBDOMINIO}`,
    JSON.stringify({
      token: 'b'.repeat(43),
      cliente: valeria,
      venceEn: '2099-01-01T00:00:00.000Z',
    }),
  );
  jest.mocked(registrarPedido).mockResolvedValueOnce(recibido);
  window.history.replaceState(null, '', `/#mesa=${TOKEN}`);
  render(
    <CuentaDelCliente subdominio={SUBDOMINIO}>
      <PedidoDeLaPestana subdominio={SUBDOMINIO}>
        <ContenidoDePrueba />
      </PedidoDeLaPestana>
    </CuentaDelCliente>,
  );
  fireEvent.click(screen.getByText('Agregar copa'));
  fireEvent.click(screen.getByText('Ver mi pedido'));
  await screen.findByText('Mesa 4');
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(await screen.findByText('Con tu cuenta')).toBeVisible();
  expect(screen.getByText('Valeria Ríos')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
  await screen.findByText('Pedido N.º 8 recibido');
  expect(registrarPedido).toHaveBeenCalledWith(
    SUBDOMINIO,
    TOKEN,
    expect.any(String),
    expect.objectContaining({ cliente: { nombre: 'Valeria Ríos' }, consumo: 'mesa' }),
    'b'.repeat(43),
  );
  expect(localStorage.getItem(`venddy:nombre:${SUBDOMINIO}`)).toBeNull();
});
