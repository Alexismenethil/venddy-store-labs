import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

const SUBDOMINIO = 'dulce-portal';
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
  expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();
  expect(screen.getByText(/Escanea el código QR de tu mesa/)).toBeVisible();
});

test('Clave nueva al cambiar el pedido', async () => {
  jest.mocked(registrarPedido).mockRejectedValue(new TypeError('Sin conexión'));
  await prepararEnvio();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
  await waitFor(() => expect(registrarPedido).toHaveBeenCalledTimes(2));
  await screen.findByRole('button', { name: 'Reintentar' });
  const primera = jest.mocked(registrarPedido).mock.calls[0]?.[2];
  expect(jest.mocked(registrarPedido).mock.calls[1]?.[2]).toBe(primera);
  fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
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
  await prepararEnvio();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
  expect(await screen.findByText('Sin stock suficiente')).toBeVisible();
  expect(screen.getByText('Copa Oreo')).toBeVisible();
  expect(screen.getByText('Quitar')).toBeVisible();
});

test('Estado al reconectar', async () => {
  jest.mocked(registrarPedido).mockResolvedValueOnce(recibido);
  await prepararEnvio();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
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
