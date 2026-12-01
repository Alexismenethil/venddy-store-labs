import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { CocinaDelNegocio } from '@/componentes/cocina/cocina-del-negocio';
import { tocarCampanilla } from '@/componentes/cocina/sonido';
import { SesionDelPersonal } from '@/componentes/personal/sesion-del-personal';
import {
  type ComandaDeCocina,
  cambiarComanda,
  consultarSesionPersonal,
  consultarTablero,
  entregarPedido,
  marcarComandasVistas,
  type TableroDeCocina,
} from '@/lib/api';
import { abrirCanalDeCocina } from '@/lib/canal-de-cocina';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarSesionPersonal: jest.fn(),
  consultarTablero: jest.fn(),
  marcarComandasVistas: jest.fn(),
  cambiarComanda: jest.fn(),
  entregarPedido: jest.fn(),
}));
jest.mock('@/lib/canal-de-cocina', () => ({ abrirCanalDeCocina: jest.fn() }));
jest.mock('@/componentes/cocina/sonido', () => ({
  armarSonido: jest.fn().mockResolvedValue(true),
  tocarCampanilla: jest.fn(),
  tocarDemora: jest.fn(),
}));

const ahora = '2026-11-29T19:00:00.000Z';
const comanda: ComandaDeCocina = {
  id: 'comanda',
  pedidoId: 'pedido',
  estacionId: 'cocina',
  numero: 3,
  mesa: 'Mesa 4',
  cliente: 'Valeria',
  consumo: 'llevar',
  estado: 'pendiente',
  estadoPedido: 'recibido',
  creadaEn: ahora,
  vistaEn: null,
  listaEn: null,
  faltan: ['Cocina'],
  lineas: [
    {
      indice: 0,
      cantidad: 2,
      producto: 'Capuchino',
      tamano: 'Único',
      sabores: [],
      extras: [],
      nota: '',
      foto: null,
    },
  ],
};
const datos = (comandas: ComandaDeCocina[]): TableroDeCocina => ({
  ahora,
  estaciones: [{ id: 'cocina', nombre: 'Cocina', orden: 0, activa: true }],
  comandas,
});
let canal: Parameters<typeof abrirCanalDeCocina>[2];

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.setItem('venddy:sesion:alameda', JSON.stringify('ficticia'));
  jest.mocked(consultarSesionPersonal).mockResolvedValue({
    venceEn: ahora,
    persona: { id: 'm', nombre: 'María', rol: 'preparacion' },
  });
  jest.mocked(consultarTablero).mockResolvedValue(datos([comanda]));
  jest.mocked(marcarComandasVistas).mockResolvedValue(undefined);
  jest.mocked(abrirCanalDeCocina).mockImplementation((_negocio, _token, acciones) => {
    canal = acciones;
    return jest.fn();
  });
});

function montar() {
  return render(
    <SesionDelPersonal subdominio="alameda">
      <CocinaDelNegocio nombre="Café Alameda" persona="María" />
    </SesionDelPersonal>,
  );
}

test('Listo con deshacer', async () => {
  jest.mocked(cambiarComanda).mockImplementation(async (_s, _t, id, estado) => {
    const hecha = {
      ...comanda,
      estado,
      estadoPedido: estado === 'lista' ? ('listo' as const) : ('en_preparacion' as const),
      listaEn: estado === 'lista' ? ahora : null,
    };
    jest.mocked(consultarTablero).mockResolvedValue(datos([hecha]));
    return { id, estado, estadoPedido: hecha.estadoPedido, listaEn: hecha.listaEn };
  });
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Marcar lista la comanda 3' }));
  expect(screen.getByRole('button', { name: 'Entregar pedido 3' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
  await waitFor(() => expect(cambiarComanda).toHaveBeenCalledTimes(2));
  expect(jest.mocked(cambiarComanda).mock.calls.map((args) => args[3])).toEqual([
    'lista',
    'pendiente',
  ]);
  expect(await screen.findByRole('button', { name: 'Marcar lista la comanda 3' })).toBeVisible();
});

test('Entrega desde el despacho', async () => {
  const lista = {
    ...comanda,
    estado: 'lista' as const,
    estadoPedido: 'listo' as const,
    listaEn: ahora,
    faltan: [],
  };
  jest.mocked(consultarTablero).mockResolvedValue(datos([lista]));
  jest.mocked(entregarPedido).mockImplementation(async () => {
    jest
      .mocked(consultarTablero)
      .mockResolvedValue(datos([{ ...lista, estadoPedido: 'entregado' }]));
    return { id: 'pedido', estadoPedido: 'entregado' };
  });
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Entregar pedido 3' }));
  expect(await screen.findByText('Entregado', { exact: true })).toBeVisible();
  expect(entregarPedido).toHaveBeenCalledWith('alameda', 'ficticia', 'pedido');
});

test('Relectura al reconectar', async () => {
  montar();
  await screen.findByText('Capuchino');
  jest.mocked(consultarTablero).mockClear();
  act(() => canal.conectado());
  await waitFor(() => expect(consultarTablero).toHaveBeenCalled());
  expect(screen.getByText('En vivo', { exact: true })).toBeVisible();
  expect(marcarComandasVistas).toHaveBeenCalledWith('alameda', 'ficticia', ['comanda']);
});

test('Sonido al llegar una comanda', async () => {
  jest.mocked(consultarTablero).mockResolvedValue(datos([]));
  montar();
  await screen.findByText('Todo al día');
  fireEvent.click(screen.getByRole('button', { name: 'Activar sonido' }));
  await screen.findByRole('button', { name: 'Silenciar sonido' });
  jest.mocked(consultarTablero).mockResolvedValue(datos([comanda]));
  act(() => canal.aviso());
  await screen.findByText('Capuchino');
  expect(tocarCampanilla).toHaveBeenCalledTimes(1);
  act(() => canal.conectado());
  await waitFor(() => expect(consultarTablero).toHaveBeenCalledTimes(3));
  expect(tocarCampanilla).toHaveBeenCalledTimes(1);
});

test('Demora resaltada en la comanda', async () => {
  jest
    .mocked(consultarTablero)
    .mockResolvedValue(datos([{ ...comanda, creadaEn: '2026-11-29T18:53:00.000Z' }]));
  montar();
  expect(await screen.findByText('7 min')).toHaveAttribute('data-demora', 'demora');
});

test('Aviso de anulación en la cocina', async () => {
  montar();
  await screen.findByText('Capuchino');
  jest.mocked(consultarTablero).mockResolvedValue(datos([]));
  act(() => canal.aviso({ comandaId: comanda.id, numero: 3, estado: 'anulada' }));
  expect(await screen.findByText('Pedido N.º 3 anulado. No lo prepares.')).toBeVisible();
  await waitFor(() => expect(screen.queryByText('Capuchino')).not.toBeInTheDocument());
});

test('Comanda con el nombre del cliente', async () => {
  montar();
  const tarjeta = await screen.findByRole('article', { name: 'Comanda 3, Mesa 4, Valeria' });
  expect(within(tarjeta).getByText('Valeria')).toBeVisible();
  expect(within(tarjeta).getByText('Mesa 4')).toBeVisible();
  expect(within(tarjeta).getByText('Para llevar')).toBeVisible();
});
