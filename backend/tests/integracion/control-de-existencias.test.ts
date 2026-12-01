import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { entornoDeCaja } from '../ayuda/caja-de-prueba';

const { crear } = entornoDeCaja();
let local: Awaited<ReturnType<typeof crear>>;
let torta: string;
let fudge: string;
beforeEach(async () => {
  local = await crear();
  const { rows } = await local.propietario.query<{ id: string; producto_id: string | null }>(
    'select id, producto_id from existencias where negocio_id = $1',
    [local.negocioId],
  );
  torta = rows.find(({ producto_id }) => producto_id === local.torta)?.id ?? '';
  fudge = rows.find(({ producto_id }) => producto_id === null)?.id ?? '';
});

function activar(productoId: string, cantidad: number) {
  return local.autorizar('post', '/inventario', local.tokens.ana).send({ productoId, cantidad });
}

function ajustar(
  id: string,
  tipo: string,
  cantidad: number,
  clave = randomUUID(),
  nota = '',
  token = local.tokens.ana,
) {
  return local
    .autorizar('post', `/inventario/${id}/ajustes`, token)
    .set('Idempotency-Key', clave)
    .send({ tipo, cantidad, nota });
}

function historial(id: string, antes?: string) {
  const solicitud = local.autorizar('get', `/inventario/${id}/movimientos`, local.tokens.ana);
  return antes ? solicitud.query({ antes }) : solicitud;
}

test('Stock controlado desde una cantidad', async () => {
  const res = await activar(local.lineaCopa.productoId, 15);
  expect(res.status).toBe(201);
  expect(res.body.cantidad).toBe(15);
  const pedido = await local
    .autorizar('post', '/pedidos', local.mesa.token)
    .set('Idempotency-Key', randomUUID())
    .send({
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [{ ...local.lineaCopa, cantidad: 1 }],
    });
  expect(pedido.status).toBe(201);
  expect(await local.stock(local.lineaCopa.productoId)).toBe(14);
  const { body } = await historial(res.body.id);
  expect(body.movimientos[1]).toMatchObject({ tipo: 'conteo', cantidad: 15, autor: 'Ana' });
});

test('Stock ya controlado', async () => {
  const res = await activar(local.torta, 99);
  expect(res).toMatchObject({ status: 409, body: { codigo: 'stock-ya-controlado' } });
  expect(await local.stock()).toBe(12);
});

test('Control desactivado con historial', async () => {
  await ajustar(torta, 'conteo', 0);
  expect((await local.autorizar('delete', `/inventario/${torta}`, local.tokens.ana)).status).toBe(
    204,
  );
  await local.pedidoTortas(1);
  expect(await local.stock()).toBe(0);
  const carta = await local.autorizar('get', '/carta', local.tokens.ana);
  expect(
    carta.body.secciones
      .flatMap((seccion: { productos: { id: string }[] }) => seccion.productos)
      .find((producto: { id: string }) => producto.id === local.torta),
  ).toMatchObject({ disponible: true });
  expect((await historial(torta)).body.movimientos).toHaveLength(1);
  expect((await activar(local.torta, 5)).status).toBe(201);
  expect((await historial(torta)).body.movimientos).toHaveLength(2);
});

test('Ajuste sin permiso', async () => {
  const res = await ajustar(torta, 'entrada', 8, randomUUID(), '', local.tokens.luis);
  expect(res).toMatchObject({ status: 403, body: { codigo: 'permiso-denegado' } });
  expect(await local.stock()).toBe(12);
});

test('Entrada de mercadería', async () => {
  const res = await ajustar(torta, 'entrada', 8, randomUUID(), 'Pedido del proveedor');
  expect(res).toMatchObject({
    status: 201,
    body: {
      cantidad: 20,
      movimiento: {
        tipo: 'entrada',
        cantidad: 8,
        nota: 'Pedido del proveedor',
        autor: 'Ana',
      },
    },
  });
  expect(await local.stock()).toBe(20);
});

test('Conteo físico', async () => {
  const res = await ajustar(torta, 'conteo', 9);
  expect(res).toMatchObject({
    status: 201,
    body: { cantidad: 9, movimiento: { tipo: 'conteo', cantidad: -3 } },
  });
  expect(await local.stock()).toBe(9);
});

test('Merma mayor que el stock', async () => {
  await ajustar(fudge, 'conteo', 2);
  const res = await ajustar(fudge, 'merma', 3);
  expect(res).toMatchObject({ status: 422, body: { codigo: 'stock-insuficiente' } });
  expect((await historial(fudge)).body.movimientos).toHaveLength(1);
});

test('Ajuste reenviado con su clave', async () => {
  const clave = randomUUID();
  const primero = await ajustar(torta, 'entrada', 8, clave);
  const segundo = await ajustar(torta, 'entrada', 8, clave);
  expect(primero.status).toBe(201);
  expect(segundo.status).toBe(200);
  expect(segundo.body).toEqual(primero.body);
  expect(await local.stock()).toBe(20);
});

test('Clave de ajuste con otro contenido', async () => {
  const clave = randomUUID();
  expect((await ajustar(torta, 'entrada', 8, clave)).status).toBe(201);
  const res = await ajustar(fudge, 'merma', 2, clave);
  expect(res).toMatchObject({ status: 409, body: { codigo: 'clave-de-idempotencia-reutilizada' } });
  expect(await local.stock()).toBe(20);
});

test('Mermas y pedidos simultáneos', async () => {
  await local.propietario.query('update existencias set cantidad = 10 where id = $1', [torta]);
  const mesas = Array.from({ length: 20 }, (_, i) => ({
    nombre: `Mesa de prueba ${i + 10}`,
    token: randomBytes(32).toString('base64url'),
  }));
  await local.propietario.query(
    'insert into mesas (negocio_id, nombre, token_resumen) select $1, nombre, token from unnest($2::text[], $3::text[]) as datos(nombre, token)',
    [
      local.negocioId,
      mesas.map(({ nombre }) => nombre),
      mesas.map(({ token }) => createHash('sha256').update(token).digest('hex')),
    ],
  );
  const respuestas = await Promise.all(
    mesas.flatMap(({ token }) => [
      ajustar(torta, 'merma', 1),
      local
        .autorizar('post', '/pedidos', token)
        .set('Idempotency-Key', randomUUID())
        .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas: [local.lineaTorta] }),
    ]),
  );
  expect(respuestas.filter(({ status }) => status === 201)).toHaveLength(10);
  expect(respuestas.every(({ status }) => status === 201 || status === 422)).toBe(true);
  expect(await local.stock()).toBe(0);
  const { body } = await historial(torta);
  expect(body.movimientos).toHaveLength(10);
  expect(body.movimientos.every(({ cantidad }: { cantidad: number }) => cantidad === -1)).toBe(
    true,
  );
});

test('Historial con autor y origen', async () => {
  const pedido = await local.pedidoTortas(2);
  expect((await local.retirar(pedido.id, 1)).status).toBe(200);
  await ajustar(torta, 'entrada', 8, randomUUID(), 'Entrega');
  const { body } = await historial(torta);
  expect(body.movimientos).toMatchObject([
    { tipo: 'entrada', autor: 'Ana', nota: 'Entrega', cantidad: 8, pedidoNumero: null },
    { tipo: 'devolucion', autor: 'Luis', cantidad: 1, pedidoNumero: pedido.numero },
    { tipo: 'reserva', autor: null, cantidad: -2, pedidoNumero: pedido.numero },
  ]);
  const { body: anterior } = await historial(torta, body.movimientos[1].id);
  expect(anterior.movimientos.map(({ id }: { id: string }) => id)).toEqual([
    body.movimientos[2].id,
  ]);
});

test('Lista del stock controlado', async () => {
  const res = await local.autorizar('get', '/inventario', local.tokens.ana);
  expect(res.status).toBe(200);
  expect(res.body.existencias).toHaveLength(2);
  expect(res.body.existencias).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ nombre: 'Torta de chocolate', cantidad: 12, tipo: 'producto' }),
      expect.objectContaining({ nombre: 'Fudge', cantidad: 10, tipo: 'topping' }),
    ]),
  );
});

test('Existencia de otro negocio', async () => {
  const otro = await crear();
  const { rows } = await otro.propietario.query<{ id: string }>(
    'select id from existencias where producto_id = $1',
    [otro.torta],
  );
  const res = await ajustar(rows[0]?.id ?? '', 'conteo', 0);
  expect(res).toMatchObject({ status: 404, body: { codigo: 'existencia-no-encontrada' } });
  expect(await otro.stock()).toBe(12);
});
