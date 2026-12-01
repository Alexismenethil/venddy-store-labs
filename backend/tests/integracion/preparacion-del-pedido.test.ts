import { entornoDeCocina } from '../ayuda/cocina-de-prueba';

const { crear } = entornoDeCocina();
let local: Awaited<ReturnType<typeof crear>>;
let maria: string;
let jorge: string;

beforeEach(async () => {
  local = await crear();
  maria = await local.token(local.maria);
  jorge = await local.token(local.jorge);
});

function tablero(token = maria) {
  return local.autorizar('get', '/cocina', token);
}
function cambiar(id: string | undefined, estado = 'lista', token = maria) {
  return local.autorizar('put', `/cocina/comandas/${id}/estado`, token).send({ estado });
}
function entregar(id: string) {
  return local.autorizar('post', `/cocina/pedidos/${id}/entrega`, maria);
}

test('Tablero de las estaciones asignadas', async () => {
  const pedido = await local.pedido();
  const res = await tablero();
  expect(res.status).toBe(200);
  expect(res.body.comandas).toMatchObject([
    { id: pedido.cocina, faltan: ['Barra'], lineas: [{ producto: 'Copa Oreo' }] },
  ]);
});

test('Administrador con todas las estaciones', async () => {
  await local.pedido();
  expect((await tablero(await local.token())).body.comandas).toHaveLength(2);
});

test('Caja con todas las estaciones', async () => {
  await local.pedido();
  const res = await tablero(await local.token(local.luis));
  expect(res.status).toBe(200);
  expect(res.body.estaciones.map(({ nombre }: { nombre: string }) => nombre)).toEqual([
    'Cocina',
    'Barra',
  ]);
  expect(res.body.comandas).toHaveLength(2);
});

test('Caja marca una comanda lista', async () => {
  const pedido = await local.pedido();
  const luis = await local.token(local.luis);
  expect((await tablero(luis)).body.comandas).toHaveLength(2);
  const res = await cambiar(pedido.barra, 'lista', luis);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ id: pedido.barra, estado: 'lista' });
});

test('Comanda con nombre y consumo', async () => {
  const res = await local
    .autorizar('post', '/pedidos', local.mesa.token)
    .set('Idempotency-Key', crypto.randomUUID())
    .send({
      cliente: { nombre: '  Valeria  ' },
      consumo: 'llevar',
      lineas: [{ ...local.lineaCopa, toppingIds: [] }],
    });
  expect(res.status).toBe(201);
  const [comanda] = (await tablero()).body.comandas;
  expect(comanda).toMatchObject({ pedidoId: res.body.id, cliente: 'Valeria', consumo: 'llevar' });
});

test('Comanda vista pasa a preparación', async () => {
  const pedido = await local.pedido();
  expect(await local.estado(pedido.id)).toBe('recibido');
  expect(
    (
      await local
        .autorizar('post', '/cocina/vistas', maria)
        .send({ comandaIds: [pedido.cocina, pedido.barra] })
    ).status,
  ).toBe(204);
  expect(await local.estado(pedido.id)).toBe('en_preparacion');
  const { rows } = await local.propietario.query(
    'select id, vista_en from comandas where pedido_id = $1',
    [pedido.id],
  );
  expect(rows).toEqual(
    expect.arrayContaining([
      { id: pedido.cocina, vista_en: expect.any(Date) },
      { id: pedido.barra, vista_en: null },
    ]),
  );
});

test('Pedido listo con todas sus comandas', async () => {
  const pedido = await local.pedido();
  expect((await cambiar(pedido.cocina)).body.estadoPedido).toBe('en_preparacion');
  expect((await cambiar(pedido.barra, 'lista', jorge)).body.estadoPedido).toBe('listo');
  expect((await cambiar(pedido.barra, 'lista', jorge)).status).toBe(200);
});

test('Comanda devuelta a la cola', async () => {
  const pedido = await local.pedido(false);
  expect((await cambiar(pedido.cocina)).status).toBe(200);
  const res = await cambiar(pedido.cocina, 'pendiente');
  expect(res.status).toBe(200);
  expect(res.body.estadoPedido).toBe('en_preparacion');
});

test('Comanda de otra estación', async () => {
  const pedido = await local.pedido();
  const res = await cambiar(pedido.barra);
  expect(res.status).toBe(404);
  expect(res.body.codigo).toBe('comanda-no-encontrada');
});

test('Comanda de un pedido entregado', async () => {
  const pedido = await local.pedido(false);
  await cambiar(pedido.cocina);
  await entregar(pedido.id);
  const res = await cambiar(pedido.cocina, 'pendiente');
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('pedido-cerrado');
});

test('Dos estaciones terminan a la vez', async () => {
  for (let ronda = 0; ronda < 20; ronda++) {
    if (ronda % 9 === 0)
      await local.propietario.query(
        'update existencias set cantidad = 100 where producto_id = $1',
        [local.torta],
      );
    const pedido = await local.pedido();
    const respuestas = await Promise.all([
      cambiar(pedido.cocina),
      cambiar(pedido.barra, 'lista', jorge),
    ]);
    expect(respuestas.map(({ status }) => status)).toEqual([200, 200]);
    expect(await local.estado(pedido.id)).toBe('listo');
  }
}, 20_000);

test('Pedido entregado desde el despacho', async () => {
  const pedido = await local.pedido(false);
  await cambiar(pedido.cocina);
  expect((await entregar(pedido.id)).body.estadoPedido).toBe('entregado');
  expect((await entregar(pedido.id)).status).toBe(200);
});

test('Entrega antes de estar listo', async () => {
  const pedido = await local.pedido();
  await cambiar(pedido.cocina);
  const res = await entregar(pedido.id);
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('pedido-no-listo');
});

test('Pedido listo para el comensal', async () => {
  const pedido = await local.pedido(false);
  await cambiar(pedido.cocina);
  const res = await local.autorizar('get', `/pedidos/${pedido.id}`, pedido.seguimiento);
  expect(res.status).toBe(200);
  expect(res.body.estado).toBe('listo');
  expect(res.body).not.toHaveProperty('comandas');
  expect(res.body.lineas[0]).not.toHaveProperty('estacionId');
});
