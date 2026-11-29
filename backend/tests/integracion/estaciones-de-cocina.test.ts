import { entornoDeCocina } from '../ayuda/cocina-de-prueba';

const { crear, otroNegocio } = entornoDeCocina();
let local: Awaited<ReturnType<typeof crear>>;
let ana: string;
beforeEach(async () => {
  local = await crear();
  ana = await local.token();
});

test('Lista de estaciones', async () => {
  const res = await local.autorizar('get', '/estaciones', ana);
  expect(res.status).toBe(200);
  expect(res.body.estaciones).toMatchObject([
    { nombre: 'Cocina', principal: true, seccionIds: [local.dulces], personalIds: [local.maria] },
    { nombre: 'Barra', principal: false, seccionIds: [local.bebidas], personalIds: [local.jorge] },
  ]);
  expect((await local.autorizar('get', '/estaciones', await local.token(local.maria))).status).toBe(
    403,
  );
});

test('Alta de estación', async () => {
  const res = await local.autorizar('post', '/estaciones', ana).send({ nombre: 'Postres' });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ nombre: 'Postres', activa: true, orden: 2 });
});

test('Nombre de estación repetido', async () => {
  const res = await local.autorizar('post', '/estaciones', ana).send({ nombre: 'barra' });
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('nombre-en-uso');
});

test('Sección movida a otra estación', async () => {
  const res = await local
    .autorizar('patch', `/estaciones/${local.cocina}`, ana)
    .send({ seccionIds: [local.bebidas] });
  expect(res.status).toBe(200);
  expect(res.body.estaciones).toMatchObject([
    { seccionIds: expect.arrayContaining([local.dulces, local.bebidas]) },
    { seccionIds: [] },
  ]);
});

test('Personal asignado a una estación', async () => {
  const res = await local
    .autorizar('patch', `/estaciones/${local.cocina}`, ana)
    .send({ personalIds: [local.jorge] });
  expect(res.status).toBe(200);
  expect(res.body.estaciones).toMatchObject([
    { personalIds: [local.jorge] },
    { personalIds: [local.jorge] },
  ]);
});

test('Sección de otro negocio sin asignar', async () => {
  const otro = await otroNegocio();
  const { rows } = await local.propietario.query<{ id: string }>(
    'select id from secciones where negocio_id = $1',
    [otro.negocioId],
  );
  const res = await local
    .autorizar('patch', `/estaciones/${local.barra}`, ana)
    .send({ seccionIds: [rows[0]?.id] });
  expect(res.status).toBe(422);
  expect(res.body.codigo).toBe('asignacion-no-valida');
  expect((await local.autorizar('get', '/estaciones', ana)).body.estaciones[1].seccionIds).toEqual([
    local.bebidas,
  ]);
});

test('Estación en uso sin desactivar', async () => {
  const res = await local
    .autorizar('patch', `/estaciones/${local.barra}`, ana)
    .send({ activa: false });
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('estacion-en-uso');
  expect((await local.autorizar('get', '/estaciones', ana)).body.estaciones[1].activa).toBe(true);
});
