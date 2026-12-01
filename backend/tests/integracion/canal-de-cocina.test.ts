import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { CanalDeTiempoReal } from '../../src/compartido/infraestructura/tiempo-real';
import { capturarBitacora } from '../ayuda/app-de-prueba';
import { entornoDeCocina } from '../ayuda/cocina-de-prueba';
import { esperarHasta } from '../ayuda/entorno-de-pruebas';

const canal = new CanalDeTiempoReal('http://localhost:3000', 50);
const registro = capturarBitacora();
const { crear } = entornoDeCocina({ canalDeTiempoReal: canal, bitacora: registro.bitacora });
let local: Awaited<ReturnType<typeof crear>>;
let origen: string;
const clientes: Socket[] = [];

beforeEach(async () => {
  local = await crear();
  const servidor = local.app.listen();
  canal.adjuntar(servidor);
  origen = `http://localhost:${(servidor.address() as AddressInfo).port}`;
});
afterEach(async () => {
  for (const cliente of clientes.splice(0)) cliente.disconnect();
  await new Promise<void>((resolve) => canal.cerrar(() => resolve()));
});

function cliente(token: string) {
  const socket = io(origen, {
    autoConnect: false,
    reconnection: false,
    auth: { subdominio: local.subdominio, token },
  });
  clientes.push(socket);
  return socket;
}

function evento<T>(socket: Socket, nombre: string) {
  return new Promise<T>((resolve, reject) => {
    const reloj = setTimeout(() => {
      socket.off(nombre, recibir);
      reject(new Error(`No se recibió ${nombre}`));
    }, 3_000);
    function recibir(dato: T) {
      clearTimeout(reloj);
      resolve(dato);
    }
    socket.once(nombre, recibir);
  });
}

async function conectar(token: string) {
  const socket = cliente(token);
  const conectado = evento(socket, 'connect');
  socket.connect();
  await conectado;
  return socket;
}

async function revocar(id: string) {
  expect(
    (await local.autorizar('delete', `/personal/${id}/sesiones`, await local.token())).status,
  ).toBe(204);
}

test('Conexión de la cocina', async () => {
  const socket = await conectar(await local.token(local.maria));
  expect(socket.connected).toBe(true);
  const aviso = evento(socket, 'comanda:nueva');
  const pedido = await local.pedido();
  expect(await aviso).toMatchObject({
    comandaId: pedido.cocina,
    pedidoId: pedido.id,
    estado: 'pendiente',
  });
});

test('Conexión con una sesión revocada', async () => {
  const token = await local.token(local.maria);
  await revocar(local.maria);
  const socket = cliente(token);
  const error = evento(socket, 'connect_error');
  socket.connect();
  expect(await error).toMatchObject({ message: 'sesion-no-valida' });
});

test('Conexión de la caja a todas las estaciones', async () => {
  const luis = await conectar(await local.token(local.luis));
  const avisos: { comandaId: string }[] = [];
  luis.on('comanda:nueva', (aviso: { comandaId: string }) => avisos.push(aviso));
  const pedido = await local.pedido();
  await esperarHasta(() => avisos.length === 2);
  expect(avisos.map(({ comandaId }) => comandaId).sort()).toEqual(
    [pedido.cocina, pedido.barra].sort(),
  );
});

test('Aviso solo a la estación del pedido', async () => {
  const maria = await conectar(await local.token(local.maria));
  const jorge = await conectar(await local.token(local.jorge));
  const recibido = evento(maria, 'comanda:nueva');
  const barra = jest.fn();
  jorge.on('comanda:nueva', barra);
  const pedido = await local.pedido(false);
  expect(await recibido).toEqual({
    comandaId: pedido.cocina,
    pedidoId: pedido.id,
    numero: 1,
    estado: 'pendiente',
  });
  await new Promise((resolver) => setTimeout(resolver, 100));
  expect(barra).not.toHaveBeenCalled();
});

test('Aviso al cambiar una comanda', async () => {
  const token = await local.token(local.maria);
  const maria = await conectar(token);
  const ana = await conectar(await local.token());
  const pedido = await local.pedido(false);
  const avisos = [evento(maria, 'comanda:actualizada'), evento(ana, 'comanda:actualizada')];
  expect(
    (
      await local
        .autorizar('put', `/cocina/comandas/${pedido.cocina}/estado`, token)
        .send({ estado: 'lista' })
    ).status,
  ).toBe(200);
  for (const aviso of await Promise.all(avisos))
    expect(aviso).toMatchObject({ comandaId: pedido.cocina, estado: 'lista' });
});

test('Fallo del canal sin perder el cambio', async () => {
  const pedido = await local.pedido(false);
  const fallo = jest.spyOn(canal, 'emitir').mockImplementationOnce(() => {
    throw new Error('sin canal');
  });
  try {
    const res = await local
      .autorizar('put', `/cocina/comandas/${pedido.cocina}/estado`, await local.token(local.maria))
      .send({ estado: 'lista' });
    expect(res.status).toBe(200);
    expect(await local.estado(pedido.id)).toBe('listo');
    expect(fallo).toHaveBeenCalledTimes(1);
  } finally {
    fallo.mockRestore();
  }
});

test('Pantalla desconectada al revocar', async () => {
  const token = await local.token(local.maria);
  const maria = await conectar(token);
  const caida = evento(maria, 'disconnect');
  await revocar(local.maria);
  await caida;
  expect(maria.connected).toBe(false);
  expect(registro.lineas.join('')).not.toContain(token);
});

test('Estación nueva sin reconectar', async () => {
  const jorge = await conectar(await local.token(local.jorge));
  const conexion = jorge.id;
  const revisada = evento(jorge, 'estaciones:actualizadas');
  const res = await local
    .autorizar('patch', `/estaciones/${local.cocina}`, await local.token())
    .send({ personalIds: [local.maria, local.jorge] });
  expect(res.status).toBe(200);
  await revisada;
  const aviso = evento(jorge, 'comanda:nueva');
  const pedido = await local.pedido(false);
  expect(await aviso).toMatchObject({ comandaId: pedido.cocina });
  expect(jorge.id).toBe(conexion);
});

test('Aviso al anular un pedido', async () => {
  const maria = await conectar(await local.token(local.maria));
  const pedido = await local.pedido(false);
  const aviso = evento(maria, 'comanda:actualizada');
  const res = await local
    .autorizar('post', `/pedidos/${pedido.id}/anulacion`, await local.token(local.luis))
    .send({ motivo: 'El cliente se retiró' });
  expect(res.status).toBe(200);
  expect(await aviso).toMatchObject({
    comandaId: pedido.cocina,
    pedidoId: pedido.id,
    estado: 'anulada',
  });
});
