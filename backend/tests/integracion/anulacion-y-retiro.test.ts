import { entornoDeCaja } from '../ayuda/caja-de-prueba';

const { crear } = entornoDeCaja();
let local: Awaited<ReturnType<typeof crear>>;
beforeEach(async () => {
  local = await crear();
});

test('Anulación con devolución de stock', async () => {
  const p = await local.pedidoTortas(2);
  expect(await local.stock()).toBe(10);
  const res = await local.anular(p.id);
  expect(res.status).toBe(200);
  expect(res.body.estado).toBe('anulado');
  expect(await local.stock()).toBe(12);
  const { rows } = await local.propietario.query(
    'select p.motivo_de_anulacion, p.anulado_por_id, m.cantidad, m.personal_id, r.devueltas from pedidos p join retiros_de_pedido r on r.pedido_id = p.id join movimientos_de_existencia m on m.origen_id = r.id where p.id = $1',
    [p.id],
  );
  expect(rows).toEqual([
    {
      motivo_de_anulacion: 'El cliente se retiró',
      anulado_por_id: local.luis,
      cantidad: 2,
      personal_id: local.luis,
      devueltas: 2,
    },
  ]);
});
test('Anulación con una comanda lista', async () => {
  const copa = local.lineaCopa.productoId;
  await local.propietario.query(
    'insert into existencias (negocio_id, producto_id, cantidad) values ($1,$2,10)',
    [local.negocioId, copa],
  );
  const p = await local.pedido();
  await local
    .autorizar('put', `/cocina/comandas/${p.barra}/estado`, local.tokens.jorge)
    .send({ estado: 'lista' });
  expect(await local.stock(copa)).toBe(8);
  expect(await local.stock()).toBe(11);
  expect((await local.anular(p.id)).status).toBe(200);
  expect(await local.stock(copa)).toBe(10);
  expect(await local.stock()).toBe(11);
  const { rows } = await local.propietario.query(
    'select indice, devueltas from retiros_de_pedido where pedido_id = $1 order by indice',
    [p.id],
  );
  expect(rows).toEqual([
    { indice: 0, devueltas: 2 },
    { indice: 1, devueltas: 0 },
  ]);
});
test('Pedido cobrado sin anular', async () => {
  await local.abrir();
  const p = await local.cobrarFresco();
  const id = p.pedidos[0].id;
  const res = await local.anular(id);
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('pedido-cobrado');
  expect(await local.stock()).toBe(11);
});
test('Anulación sin permiso', async () => {
  const p = await local.pedidoTortas();
  const res = await local.anular(p.id, local.tokens.maria);
  expect(res.status).toBe(403);
  expect(res.body.codigo).toBe('permiso-denegado');
});
test('Pedido anulado para el comensal', async () => {
  const p = await local.pedidoTortas();
  await local.anular(p.id);
  const res = await local.autorizar('get', `/pedidos/${p.id}`, p.seguimiento);
  expect(res.status).toBe(200);
  expect(res.body.estado).toBe('anulado');
  expect(JSON.stringify(res.body)).not.toContain('El cliente se retiró');
  expect(res.body).not.toHaveProperty('anuladoPorId');
});
test('Unidades retiradas de una línea', async () => {
  const p = await local.pedidoTortas();
  const res = await local.retirar(p.id, 1);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({
    totalCentimos: 1200,
    lineas: [{ cantidad: 1, subtotalCentimos: 1200 }],
  });
  expect((await local.retirar(p.id, 1)).body).toEqual(res.body);
  expect(await local.stock()).toBe(11);
  const tablero = await local.autorizar('get', '/cocina', local.tokens.jorge);
  expect(tablero.body.comandas[0].lineas[0].cantidad).toBe(1);
  expect((await local.retirar(p.id, 3)).body.codigo).toBe('cantidad-no-valida');
});
test('Retiro de la última unidad', async () => {
  const p = await local.pedidoTortas(1);
  const r = await local.retirar(p.id, 0);
  expect(r.status).toBe(200);
  expect(r.body).toMatchObject({ estado: 'anulado', totalCentimos: 0, lineas: [] });
  expect((await local.retirar(p.id, 0)).status).toBe(200);
  expect(await local.stock()).toBe(12);
});
test('Comanda anulada fuera del tablero', async () => {
  const p = await local.pedido(false);
  await local.anular(p.id);
  expect((await local.autorizar('get', '/cocina', local.tokens.maria)).body.comandas).toEqual([]);
});
test('Comanda vaciada por un retiro', async () => {
  const p = await local.pedido();
  await local
    .autorizar('put', `/cocina/comandas/${p.cocina}/estado`, local.tokens.maria)
    .send({ estado: 'lista' });
  expect((await local.retirar(p.id, 0, 1)).body.estado).toBe('listo');
  expect((await local.autorizar('get', '/cocina', local.tokens.jorge)).body.comandas).toEqual([]);
});
test('Comanda de un pedido anulado', async () => {
  const p = await local.pedido(false);
  await local.anular(p.id);
  const r = await local
    .autorizar('put', `/cocina/comandas/${p.cocina}/estado`, local.tokens.maria)
    .send({ estado: 'lista' });
  expect(r.status).toBe(409);
  expect(r.body.codigo).toBe('pedido-cerrado');
});
