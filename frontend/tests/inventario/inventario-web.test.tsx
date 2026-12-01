import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { InventarioDelNegocio } from '@/componentes/inventario/inventario-del-negocio';
import {
  ajustarExistencia,
  consultarExistencias,
  consultarMovimientos,
} from '@/lib/api-de-inventario';
import { ErrorDeLaApi } from '@/lib/cliente-http';

jest.mock('@/lib/api-de-inventario');
jest.mock('@/componentes/personal/sesion-del-personal', () => ({
  useSesionDelPersonal: () => ({ subdominio: 'dulce-portal', ejecutar }),
  mensajeDelPersonal: (error: Error) => error.message,
}));

const ejecutar = (peticion: (token: string) => unknown) => peticion('token-admin');
const torta = {
  id: 'torta',
  nombre: 'Torta de chocolate',
  cantidad: 2,
  tipo: 'producto',
  productoId: '1',
  toppingId: null,
  foto: null,
} as const;
const fresas = {
  id: 'fresas',
  nombre: 'Fresas frescas',
  cantidad: 0,
  tipo: 'topping',
  productoId: null,
  toppingId: '2',
  foto: null,
} as const;
const movimiento = {
  id: 'm1',
  tipo: 'entrada' as const,
  cantidad: 2,
  nota: 'Entrega',
  autor: 'Ana',
  pedidoNumero: 7,
  creadoEn: '2026-11-30T18:00:00Z',
};

beforeAll(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value() {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value() {
        this.open = false;
      },
    },
  });
});
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(consultarExistencias).mockResolvedValue([torta, fresas]);
  jest.mocked(ajustarExistencia).mockResolvedValue({ cantidad: 1, movimiento });
  jest.mocked(consultarMovimientos).mockResolvedValue({ movimientos: [movimiento], antes: null });
});

test('Agotados en la vista Stock', async () => {
  render(<InventarioDelNegocio />);
  expect(await screen.findByText('Torta de chocolate')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Agotados' }));
  expect(screen.queryByText('Torta de chocolate')).not.toBeInTheDocument();
  expect(screen.getByText('Fresas frescas')).toBeInTheDocument();
});

test('Una unidad menos con un toque', async () => {
  render(<InventarioDelNegocio />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Restar una unidad a Torta de chocolate' }),
  );
  await waitFor(() =>
    expect(ajustarExistencia).toHaveBeenCalledWith(
      'dulce-portal',
      'token-admin',
      'torta',
      expect.any(String),
      { tipo: 'merma', cantidad: 1 },
    ),
  );
});

test('Merma rechazada en la web', async () => {
  jest.mocked(ajustarExistencia).mockRejectedValue(
    new ErrorDeLaApi(422, {
      type: 'https://venddy.store/problemas/stock-insuficiente',
      title: 'Solo quedan dos unidades.',
      status: 422,
      codigo: 'stock-insuficiente',
      idSolicitud: 'prueba',
    }),
  );
  render(<InventarioDelNegocio />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ajustar Torta de chocolate' }));
  fireEvent.click(screen.getByRole('button', { name: 'Merma' }));
  fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar ajuste' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Solo quedan dos unidades.');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('Historial en la web', async () => {
  render(<InventarioDelNegocio />);
  fireEvent.click(await screen.findByRole('button', { name: 'Historial de Torta de chocolate' }));
  expect(await screen.findByText('Entrega')).toBeInTheDocument();
  expect(screen.getByText(/Ana/)).toBeInTheDocument();
  expect(screen.getByText('Pedido N.º 7')).toBeInTheDocument();
});
