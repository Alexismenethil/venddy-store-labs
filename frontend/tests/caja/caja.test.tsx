import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { CajaDelNegocio } from '@/componentes/caja/caja-del-negocio';
import { SesionDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { consultarSesionPersonal } from '@/lib/api';
import {
  abrirTurno,
  anularPedido,
  type CuentaPorCobrar,
  cobrarCuenta,
  consultarCuentas,
  consultarNota,
  consultarTurno,
  listarCobros,
  type NotaDeVenta,
  retirarUnidades,
  type TurnoDeCaja,
} from '@/lib/api-de-caja';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarSesionPersonal: jest.fn(),
}));
jest.mock('@/lib/api-de-caja', () => ({
  abrirTurno: jest.fn(),
  anularPedido: jest.fn(),
  cerrarTurno: jest.fn(),
  cobrarCuenta: jest.fn(),
  consultarCuentas: jest.fn(),
  consultarNota: jest.fn(),
  consultarTurno: jest.fn(),
  listarCobros: jest.fn(),
  retirarUnidades: jest.fn(),
}));

const hora = '2026-11-29T21:00:00.000Z';
const turno: TurnoDeCaja = {
  id: 'turno',
  aperturaPorId: 'l',
  abiertoEn: hora,
  fondoCentimos: 10000,
  cobros: 1,
  totalCobradoCentimos: 3000,
  ingresosCentimos: 0,
  retirosCentimos: 0,
  efectivoEsperadoCentimos: 13000,
  totalesPorMedio: { efectivo: 3000, yape: 0, plin: 0, tarjeta: 0, transferencia: 0 },
};
const cuenta: CuentaPorCobrar = {
  mesaId: 'm4',
  mesa: 'Mesa 4',
  totalCentimos: 3200,
  recibidoEn: hora,
  pedidos: [
    {
      id: 'pedido',
      numero: 12,
      estado: 'entregado',
      mesa: 'Mesa 4',
      cliente: { nombre: 'Valeria' },
      consumo: 'llevar',
      totalCentimos: 3200,
      recibidoEn: hora,
      lineas: [
        {
          indice: 0,
          productoId: 't',
          producto: 'Torta de chocolate',
          tamanoId: 'g',
          tamano: 'Tajada',
          cantidad: 2,
          nota: '',
          precioUnitarioCentimos: 1600,
          subtotalCentimos: 3200,
          sabores: [],
          toppings: [],
        },
      ],
    },
  ],
};
const nota: NotaDeVenta = {
  id: 'cobro',
  turnoId: 'turno',
  numero: 1,
  numeroDeNota: 'NV-000001',
  mesa: 'Mesa 4',
  cajero: 'Luis',
  totalCentimos: 3200,
  vueltoCentimos: 0,
  creadoEn: hora,
  pedidos: cuenta.pedidos,
  pagos: [{ medio: 'yape', montoCentimos: 3200 }],
  leyenda: 'Documento sin validez tributaria.',
};

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem('venddy:sesion:alameda', JSON.stringify('ficticia'));
  jest
    .mocked(consultarSesionPersonal)
    .mockResolvedValue({ venceEn: hora, persona: { id: 'l', nombre: 'Luis', rol: 'caja' } });
  jest.mocked(consultarTurno).mockResolvedValue(turno);
  jest.mocked(consultarCuentas).mockResolvedValue({ cuentas: [cuenta] });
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
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function montar() {
  return render(
    <SesionDelPersonal subdominio="alameda">
      <CajaDelNegocio nombre="Café Alameda" persona="Luis" />
    </SesionDelPersonal>,
  );
}

async function abrirCuenta() {
  fireEvent.click(await screen.findByRole('button', { name: 'Ver cuenta de Mesa 4' }));
}
async function abrirCobro() {
  await abrirCuenta();
  fireEvent.click(await screen.findByRole('button', { name: 'Cobrar' }));
}

test('Apertura del turno en la web', async () => {
  jest.mocked(consultarTurno).mockResolvedValue(null);
  jest.mocked(abrirTurno).mockImplementation(async () => {
    const abierto = { ...turno, cobros: 0, efectivoEsperadoCentimos: 10000 };
    jest.mocked(consultarTurno).mockResolvedValue(abierto);
    return abierto;
  });
  montar();
  fireEvent.change(await screen.findByLabelText('Fondo inicial'), { target: { value: '100.00' } });
  fireEvent.click(screen.getByRole('button', { name: 'Abrir turno' }));
  await waitFor(() => expect(abrirTurno).toHaveBeenCalledWith('alameda', 'ficticia', 10000));
  expect(await screen.findByText('S/ 100.00', { exact: true })).toBeVisible();
});

test('Arqueo con diferencia en la web', async () => {
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar turno' }));
  const hoja = screen.getByRole('dialog', { name: 'Cerrar turno' });
  fireEvent.change(within(hoja).getByLabelText('Efectivo contado'), {
    target: { value: '125.00' },
  });
  expect(within(hoja).getByText('−S/ 5.00')).toBeVisible();
  const confirmar = within(hoja).getByRole('button', { name: 'Confirmar cierre' });
  expect(confirmar).toBeDisabled();
  fireEvent.change(within(hoja).getByLabelText('Observación'), {
    target: { value: 'Vuelto mal entregado' },
  });
  expect(confirmar).toBeEnabled();
});

test('Vuelto en efectivo', async () => {
  montar();
  await abrirCobro();
  const hoja = screen.getByRole('dialog', { name: 'Cobrar a Mesa 4' });
  fireEvent.change(within(hoja).getByLabelText('Efectivo recibido'), {
    target: { value: '50.00' },
  });
  expect(within(hoja).getByText('S/ 18.00', { exact: true })).toBeVisible();
  expect(within(hoja).getByRole('button', { name: 'Confirmar cobro' })).toBeEnabled();
});

test('Medios de pago con su logo', async () => {
  montar();
  await abrirCobro();
  const hoja = screen.getByRole('dialog', { name: 'Cobrar a Mesa 4' });
  const medios = ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'];
  for (const nombre of medios) {
    const boton = within(hoja).getByRole('button', { name: nombre });
    const logo = boton.querySelector('img');
    expect(logo).toHaveAttribute('alt', '');
    expect(logo).toHaveAttribute('data-medio', nombre.toLowerCase());
  }
  expect(within(hoja).getByRole('button', { name: 'Efectivo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('Conserva la clave al reintentar un cobro con el mismo contenido', async () => {
  jest
    .mocked(cobrarCuenta)
    .mockRejectedValueOnce(new Error('Red interrumpida'))
    .mockResolvedValueOnce(nota);
  montar();
  await abrirCobro();
  const hoja = screen.getByRole('dialog', { name: 'Cobrar a Mesa 4' });
  fireEvent.click(within(hoja).getByRole('button', { name: /^Yape$/ }));
  fireEvent.click(within(hoja).getByRole('button', { name: 'Confirmar cobro' }));
  fireEvent.click(await within(hoja).findByRole('button', { name: 'Reintentar cobro' }));
  expect(await screen.findByText('NV-000001', { exact: true })).toBeVisible();
  expect(jest.mocked(cobrarCuenta).mock.calls[0]).toEqual(jest.mocked(cobrarCuenta).mock.calls[1]);
});

test('Cuenta nueva sin recargar', async () => {
  jest.useFakeTimers();
  jest.mocked(consultarCuentas).mockResolvedValueOnce({ cuentas: [] });
  montar();
  await screen.findByText('Caja en calma');
  await act(async () => {
    await jest.advanceTimersByTimeAsync(25_000);
  });
  expect(await screen.findByRole('button', { name: 'Ver cuenta de Mesa 4' })).toBeVisible();
});

test('Nota reimpresa desde los cobros del turno', async () => {
  const imprimir = jest.spyOn(window, 'print').mockImplementation(() => {});
  jest.mocked(listarCobros).mockResolvedValue({ cobros: [nota] });
  jest.mocked(consultarNota).mockResolvedValue(nota);
  montar();
  await screen.findByText('Efectivo esperado');
  fireEvent.click(screen.getByRole('button', { name: 'Cobros del turno' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Reimprimir NV-000001' }));
  expect(await screen.findByRole('dialog', { name: 'Nota de venta' })).toBeVisible();
  expect(await screen.findByText(/sin validez tributaria/i)).toBeVisible();
  await waitFor(() => expect(imprimir).toHaveBeenCalledTimes(1));
});

test('Anulación con motivo desde la web', async () => {
  montar();
  await abrirCuenta();
  fireEvent.click(await screen.findByRole('button', { name: 'Anular pedido 12' }));
  const confirmar = screen.getByRole('button', { name: 'Confirmar anulación' });
  fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'Corto' } });
  expect(confirmar).toBeDisabled();
  expect(anularPedido).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'El cliente se retiró' } });
  fireEvent.click(confirmar);
  await waitFor(() =>
    expect(anularPedido).toHaveBeenCalledWith(
      'alameda',
      'ficticia',
      'pedido',
      'El cliente se retiró',
    ),
  );
});

test('Unidades quitadas desde la web', async () => {
  jest.mocked(retirarUnidades).mockImplementation(async () => {
    const p = cuenta.pedidos[0];
    if (!p) throw new Error('Falta pedido de prueba');
    const nuevo = {
      ...p,
      totalCentimos: 1600,
      lineas: p.lineas.map((l) => ({ ...l, cantidad: 1, subtotalCentimos: 1600 })),
    };
    jest
      .mocked(consultarCuentas)
      .mockResolvedValue({ cuentas: [{ ...cuenta, totalCentimos: 1600, pedidos: [nuevo] }] });
    return nuevo;
  });
  montar();
  await abrirCuenta();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Quitar unidades de Torta de chocolate' }),
  );
  fireEvent.change(screen.getByLabelText('Unidades que quedan'), { target: { value: '1' } });
  fireEvent.change(screen.getByLabelText('Motivo'), {
    target: { value: 'El cliente pidió solo una' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar retiro' }));
  await waitFor(() =>
    expect(retirarUnidades).toHaveBeenCalledWith(
      'alameda',
      'ficticia',
      'pedido',
      0,
      1,
      'El cliente pidió solo una',
    ),
  );
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Ver cuenta de Mesa 4' })).toHaveTextContent(
      'S/ 16.00',
    ),
  );
});

test('Cuenta para llevar en la caja', async () => {
  montar();
  await abrirCuenta();
  const pedido = (await screen.findAllByRole('heading', { name: 'Pedido N.º 12' }))[0]?.closest(
    'li',
  ) as HTMLElement;
  expect(within(pedido).getByText('Valeria')).toBeVisible();
  expect(within(pedido).getByText('Para llevar')).toBeVisible();
});
