import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { origenDeLaCarta } from '@/app/cuenta/google/ventana-de-google';
import { urlDeLaVentanaDeGoogle } from '@/componentes/cuenta/acceso-con-google';
import { BotonDeGoogle } from '@/componentes/cuenta/boton-de-google';
import { BotonDeLaCuenta } from '@/componentes/cuenta/boton-de-la-cuenta';
import { CuentaDelCliente, useCuenta } from '@/componentes/cuenta/cuenta-del-cliente';
import { HojaDeLaCuenta } from '@/componentes/cuenta/hoja-de-la-cuenta';
import { cuandoSePidio } from '@/componentes/cuenta/pedidos-de-la-cuenta';
import { PedidoDeLaPestana } from '@/componentes/pedido/pedido-de-la-pestana';
import { ErrorDeLaApi } from '@/lib/api';
import {
  cerrarSesionDeCliente,
  consultarAccesoDeClientes,
  consultarMisPedidos,
  consultarSesionDeCliente,
  ingresarCliente,
  type PedidoDelCliente,
} from '@/lib/api-de-clientes';

jest.mock('@/lib/api-de-clientes', () => ({
  ...jest.requireActual('@/lib/api-de-clientes'),
  consultarAccesoDeClientes: jest.fn(),
  consultarSesionDeCliente: jest.fn(),
  ingresarCliente: jest.fn(),
  cerrarSesionDeCliente: jest.fn(),
  consultarMisPedidos: jest.fn(),
}));

const SUBDOMINIO = 'dulce-portal';
const CLAVE = `venddy:cliente:${SUBDOMINIO}`;
const TOKEN = 'c'.repeat(43);
const valeria = {
  id: 'valeria',
  nombre: 'Valeria Ríos',
  correo: 'valeria.rios@correo.test',
  foto: null,
};
const sesion = { token: TOKEN, cliente: valeria, venceEn: '2099-01-01T00:00:00.000Z' };

function HojaAbierta() {
  const { hojaAbierta } = useCuenta();
  return hojaAbierta ? <HojaDeLaCuenta negocio="Dulce Portal" /> : null;
}

const montar = () =>
  render(
    <CuentaDelCliente subdominio={SUBDOMINIO}>
      <PedidoDeLaPestana subdominio={SUBDOMINIO}>
        <BotonDeLaCuenta />
        <HojaAbierta />
      </PedidoDeLaPestana>
    </CuentaDelCliente>,
  );

function pedido(numero: number, cambios: Partial<PedidoDelCliente> = {}): PedidoDelCliente {
  return {
    id: `p${numero}`,
    numero,
    estado: 'entregado',
    consumo: 'mesa',
    mesa: 'Mesa 4',
    recibidoEn: new Date().toISOString(),
    totalCentimos: 1700,
    lineas: [{ producto: 'Crepe tropical', tamano: 'Simple', cantidad: 1 }],
    seguimiento: 'd'.repeat(43),
    ...cambios,
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  delete window.google;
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
  jest.mocked(consultarAccesoDeClientes).mockResolvedValue({ proveedor: 'local' });
  jest.mocked(consultarSesionDeCliente).mockResolvedValue({
    cliente: valeria,
    venceEn: sesion.venceEn,
  });
  jest.mocked(consultarMisPedidos).mockResolvedValue([]);
  jest.mocked(cerrarSesionDeCliente).mockResolvedValue(undefined);
});

test('Ingreso con una cuenta de prueba', async () => {
  jest.mocked(ingresarCliente).mockResolvedValue({ ...sesion });
  const { unmount } = montar();
  fireEvent.click(screen.getByRole('button', { name: 'Tu cuenta' }));
  expect(screen.getByRole('heading', { name: 'Pide como en casa' })).toBeVisible();
  fireEvent.click(await screen.findByRole('button', { name: /Entrar como Valeria Ríos/ }));
  expect(await screen.findByRole('heading', { name: 'Valeria Ríos' })).toBeVisible();
  expect(screen.getByText('valeria.rios@correo.test')).toBeVisible();
  expect(jest.mocked(ingresarCliente).mock.calls[0]?.[1]).toMatch(/^local\.[\w-]+$/);
  unmount();
  montar();
  expect(screen.getByRole('button', { name: 'Tu cuenta: Valeria Ríos' })).toBeVisible();
});

test('Google se abre en el dominio raíz y vuelve a la carta', async () => {
  const abrir = jest.spyOn(window, 'open').mockReturnValue(window);
  jest.spyOn(window, 'close').mockImplementation();
  jest
    .mocked(consultarAccesoDeClientes)
    .mockResolvedValue({ proveedor: 'google', clienteId: 'venddy.apps.googleusercontent.com' });
  jest.mocked(ingresarCliente).mockResolvedValue({ ...sesion });
  montar();
  await waitFor(() => expect(consultarAccesoDeClientes).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Tu cuenta' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Continuar con Google' }));
  const url = abrir.mock.calls[0]?.[0] as URL;
  expect(url.pathname).toBe('/cuenta/google');
  expect(url.searchParams.get('negocio')).toBe(SUBDOMINIO);
  const estado = url.searchParams.get('estado');
  const avisar = (cambios: Partial<MessageEventInit>) =>
    act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: url.origin,
          source: window,
          data: { tipo: 'venddy-google', credencial: 'credencial-de-google', estado },
          ...cambios,
        }),
      );
    });
  await avisar({ origin: 'https://ajeno.test' });
  await avisar({ data: { tipo: 'venddy-google', credencial: 'otra', estado: 'otro' } });
  expect(ingresarCliente).not.toHaveBeenCalled();
  await avisar({});
  expect(ingresarCliente).toHaveBeenCalledWith(SUBDOMINIO, 'credencial-de-google');
  expect(await screen.findByRole('heading', { name: 'Valeria Ríos' })).toBeVisible();
});

test('Ventana de Google en el dominio raíz', () => {
  const url = urlDeLaVentanaDeGoogle(
    'dulce-portal',
    { protocol: 'https:', host: 'dulce-portal.venddy.store' },
    'estado',
  );
  expect(url.origin).toBe('https://venddy.store');
  expect(url.searchParams.get('origen')).toBe('https://dulce-portal.venddy.store');
  const raiz = { protocol: 'https:', host: 'venddy.store', origin: 'https://venddy.store' };
  expect(origenDeLaCarta('dulce-portal', 'https://dulce-portal.venddy.store', raiz)).toBe(
    'https://dulce-portal.venddy.store',
  );
  expect(origenDeLaCarta('dulce-portal', 'https://venddy.store', raiz)).toBe(
    'https://venddy.store',
  );
  expect(
    origenDeLaCarta('dulce-portal', 'https://cafe-alameda.venddy.store', raiz),
  ).toBeUndefined();
  expect(origenDeLaCarta('dulce-portal', 'https://ajeno.test', raiz)).toBeUndefined();
  expect(origenDeLaCarta('www', 'https://www.venddy.store', raiz)).toBeUndefined();
});

test('Cuenta vencida en la carta', async () => {
  localStorage.setItem(CLAVE, JSON.stringify(sesion));
  jest.mocked(consultarSesionDeCliente).mockRejectedValue(new ErrorDeLaApi(401));
  montar();
  await waitFor(() => expect(localStorage.getItem(CLAVE)).toBeNull());
  expect(screen.getByRole('button', { name: 'Tu cuenta' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Tu cuenta' }));
  expect(screen.getByRole('heading', { name: 'Pide como en casa' })).toBeVisible();
});

test('Mis pedidos en la cuenta', async () => {
  localStorage.setItem(CLAVE, JSON.stringify(sesion));
  jest
    .mocked(consultarMisPedidos)
    .mockResolvedValue([
      pedido(14, { estado: 'en_preparacion', consumo: 'llevar', totalCentimos: 3100 }),
      pedido(9, { recibidoEn: '2026-11-20T15:30:00.000Z' }),
    ]);
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Tu cuenta: Valeria Ríos' }));
  const lista = await screen.findByRole('list', { name: 'Tus pedidos' });
  const filas = within(lista).getAllByRole('listitem');
  expect(filas[0]).toHaveTextContent('Pedido N.º 14');
  expect(filas[0]).toHaveTextContent('En preparación');
  expect(filas[0]).toHaveTextContent('Para llevar');
  expect(filas[0]).toHaveTextContent('S/ 31.00');
  expect(within(filas[0] as HTMLElement).getByRole('progressbar')).toBeInTheDocument();
  expect(filas[1]).toHaveTextContent('Entregado');
  expect(filas[1]).toHaveTextContent('Mesa 4');
  expect(consultarMisPedidos).toHaveBeenCalledWith(SUBDOMINIO, TOKEN);
});

test('Cierre de sesión del cliente', async () => {
  localStorage.setItem(CLAVE, JSON.stringify(sesion));
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Tu cuenta: Valeria Ríos' }));
  expect(await screen.findByText(/Todavía no hay pedidos en tu cuenta/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  expect(await screen.findByRole('heading', { name: 'Pide como en casa' })).toBeVisible();
  expect(cerrarSesionDeCliente).toHaveBeenCalledWith(SUBDOMINIO, TOKEN);
  expect(localStorage.getItem(CLAVE)).toBeNull();
});

test('avisa si la cuenta no entra y si las cuentas no están disponibles', async () => {
  jest.mocked(ingresarCliente).mockRejectedValueOnce(new ErrorDeLaApi(401));
  jest.mocked(ingresarCliente).mockRejectedValueOnce(new TypeError('Sin conexión'));
  const { unmount } = montar();
  fireEvent.click(screen.getByRole('button', { name: 'Tu cuenta' }));
  const elegir = await screen.findByRole('button', { name: /Entrar como Diego Paredes/ });
  fireEvent.click(elegir);
  expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos comprobar tu cuenta');
  fireEvent.click(elegir);
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Revisa la conexión'));
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar tu cuenta' }));
  expect(screen.queryByRole('heading', { name: 'Pide como en casa' })).not.toBeInTheDocument();
  unmount();
  jest.mocked(consultarAccesoDeClientes).mockRejectedValue(new TypeError('Sin conexión'));
  montar();
  fireEvent.click(screen.getByRole('button', { name: 'Tu cuenta' }));
  expect(await screen.findByText(/no están disponibles por ahora/)).toBeVisible();
});

test('Google que no carga se explica', async () => {
  render(<BotonDeGoogle clienteId="venddy.apps.googleusercontent.com" alRecibir={jest.fn()} />);
  const script = document.head.querySelector<HTMLScriptElement>(
    'script[src="https://accounts.google.com/gsi/client"]',
  );
  expect(script).not.toBeNull();
  act(() => {
    script?.dispatchEvent(new Event('error'));
  });
  expect(await screen.findByText(/No pudimos cargar Google/)).toBeVisible();
  script?.remove();
});

test('la fecha del pedido dice hoy, ayer o el día', () => {
  const ahora = new Date('2026-12-01T18:00:00.000Z');
  expect(cuandoSePidio('2026-12-01T17:30:00.000Z', ahora)).toMatch(/^Hoy · /);
  expect(cuandoSePidio('2026-11-30T17:30:00.000Z', ahora)).toMatch(/^Ayer · /);
  expect(cuandoSePidio('2026-11-20T17:30:00.000Z', ahora)).toMatch(/^20 nov · /);
});
