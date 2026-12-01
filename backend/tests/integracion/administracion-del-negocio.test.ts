import { randomUUID } from 'node:crypto';
import { entornoDePersonal } from '../ayuda/personal-de-prueba';

const entorno = entornoDePersonal();
let caso: Awaited<ReturnType<typeof entorno.crear>>;
let admin: string;
beforeEach(async () => {
  caso = await entorno.crear();
  admin = await caso.token();
});

test('Lista del personal sin PIN', async () => {
  const res = await caso.autorizar('get', '/personal', admin);
  expect(res.status).toBe(200);
  expect(res.body.personal).toHaveLength(3);
  expect(Object.keys(res.body.personal[0]).sort()).toEqual([
    'activo',
    'bloqueadoHasta',
    'id',
    'nombre',
    'rol',
  ]);
});

test('Alta de personal', async () => {
  const res = await caso
    .autorizar('post', '/personal', admin)
    .send({ nombre: 'Pedro', rol: 'preparacion', pin: '582941' });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ nombre: 'Pedro', rol: 'preparacion', activo: true });
  expect((await caso.ingresar(res.body.id, '582941')).status).toBe(201);
});

test('Nombre de personal repetido', async () => {
  const res = await caso
    .autorizar('post', '/personal', admin)
    .send({ nombre: 'luis', rol: 'preparacion', pin: '582941' });
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('nombre-en-uso');
});

test('PIN demasiado simple', async () => {
  for (const pin of ['123456', '777777']) {
    const res = await caso
      .autorizar('post', '/personal', admin)
      .send({ nombre: 'Pedro', rol: 'caja', pin });
    expect(res.status).toBe(422);
    expect(res.body.codigo).toBe('pin-demasiado-simple');
  }
});

test('PIN restablecido', async () => {
  const viejo = await caso.token(caso.luis);
  for (let i = 0; i < 5; i++) await caso.ingresar(caso.luis, '000001');
  expect((await caso.ingresar(caso.luis)).status).toBe(429);
  const res = await caso
    .autorizar('put', `/personal/${caso.luis}/pin`, admin)
    .send({ pin: '582941' });
  expect(res.status).toBe(204);
  expect((await caso.autorizar('get', '/sesion', viejo)).status).toBe(401);
  expect((await caso.ingresar(caso.luis)).status).toBe(401);
  expect((await caso.ingresar(caso.luis, '582941')).status).toBe(201);
});

test('Personal desactivado sin acceso', async () => {
  const token = await caso.token(caso.luis);
  expect(
    (await caso.autorizar('patch', `/personal/${caso.luis}`, admin).send({ activo: false })).status,
  ).toBe(200);
  expect((await caso.autorizar('get', '/sesion', token)).status).toBe(401);
  expect((await caso.ingresar(caso.luis)).status).toBe(401);
});

test('Último administrador protegido', async () => {
  for (const cambio of [{ rol: 'caja' }, { activo: false }]) {
    const res = await caso.autorizar('patch', `/personal/${caso.ana}`, admin).send(cambio);
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('ultimo-administrador');
  }
  expect((await caso.autorizar('get', '/sesion', admin)).body.persona.rol).toBe('administrador');
});

test('Dos administradores a la vez', async () => {
  const marta = await caso.crearPersona('Marta', 'administrador');
  const suToken = await caso.token(marta);
  // Las dos solicitudes deben autenticar su rol antes de competir por el bloqueo.
  const bloqueo = await caso.propietario.connect();
  let enEspera = 0;
  const resultados = (async () => {
    await bloqueo.query('begin');
    const solicitudes = (async () => {
      await bloqueo.query('select id from personal where negocio_id=$1 order by id for update', [
        caso.negocioId,
      ]);
      const respuestas = Promise.all([
        caso.autorizar('patch', `/personal/${caso.ana}`, suToken).send({ rol: 'caja' }),
        caso.autorizar('patch', `/personal/${marta}`, admin).send({ rol: 'caja' }),
      ]);
      const plazo = Date.now() + 3500;
      while (Date.now() < plazo) {
        const { rows } = await caso.propietario.query(
          "select count(*)::int as total from pg_stat_activity where wait_event_type = 'Lock' and query like '%SELECT id FROM personal WHERE activo AND rol =%' and datname=current_database()",
        );
        enEspera = rows[0].total;
        if (enEspera >= 2) break;
        await new Promise((resolver) => setTimeout(resolver, 20));
      }
      return { respuestas };
    })();
    try {
      const { respuestas } = await solicitudes;
      await bloqueo.query('commit');
      return respuestas;
    } catch (error) {
      await bloqueo.query('rollback');
      throw error;
    }
  })();
  const respuestas = await resultados.finally(() => bloqueo.release());
  expect(enEspera).toBeGreaterThanOrEqual(2);
  expect(respuestas.map(({ status }) => status).sort()).toEqual([200, 409]);
  expect(respuestas.find(({ status }) => status === 409)?.body.codigo).toBe('ultimo-administrador');
  const { rows } = await caso.propietario.query(
    "select count(*)::int as total from personal where negocio_id=$1 and rol='administrador' and activo",
    [caso.negocioId],
  );
  expect(rows[0].total).toBe(1);
});

test('Operación sin permiso', async () => {
  const res = await caso.autorizar('get', '/mesas', await caso.token(caso.luis));
  expect(res.status).toBe(403);
  expect(res.body.codigo).toBe('permiso-denegado');
});

test('Rol cambiado sin volver a ingresar', async () => {
  const marta = await caso.crearPersona('Marta', 'administrador');
  const token = await caso.token(marta);
  expect((await caso.autorizar('get', '/mesas', token)).status).toBe(200);
  expect(
    (await caso.autorizar('patch', `/personal/${marta}`, admin).send({ rol: 'caja' })).status,
  ).toBe(200);
  expect((await caso.autorizar('get', '/mesas', token)).status).toBe(403);
});

test('Operación repetida tras revocar', async () => {
  const marta = await caso.crearPersona('Marta', 'administrador');
  const token = await caso.token(marta);
  expect((await caso.autorizar('delete', `/personal/${marta}/sesiones`, admin)).status).toBe(204);
  const resultados = await Promise.all(
    Array.from({ length: 100 }, () => caso.autorizar('get', '/mesas', token)),
  );
  expect(resultados).toHaveLength(100);
  for (const res of resultados) {
    expect(res.status).toBe(401);
    expect(res.body.codigo).toBe('sesion-no-valida');
    expect(res.body).not.toHaveProperty('mesas');
  }
}, 30_000);

test('Lista de mesas', async () => {
  for (const nombre of ['Mesa 10', 'Mesa 2', 'Barra']) {
    expect((await caso.autorizar('post', '/mesas', admin).send({ nombre })).status).toBe(201);
  }
  const res = await caso.autorizar('get', '/mesas', admin);
  expect(res.status).toBe(200);
  expect(res.body.mesas.map(({ nombre }: { nombre: string }) => nombre)).toEqual([
    'Barra',
    'Mesa 2',
    'Mesa 4',
    'Mesa 5',
    'Mesa 10',
  ]);
  expect(Object.keys(res.body.mesas[0]).sort()).toEqual(['activa', 'id', 'nombre']);
});

test('Alta de mesa', async () => {
  const res = await caso.autorizar('post', '/mesas', admin).send({ nombre: 'Terraza 1' });
  expect(res.status).toBe(201);
  expect(res.body.token).toMatch(/^[\w-]{43}$/);
  const mesa = await caso.autorizar('get', '/mesa', res.body.token);
  expect(mesa.status).toBe(200);
  expect(mesa.body.nombre).toBe('Terraza 1');
});

test('Nombre de mesa repetido', async () => {
  const res = await caso.autorizar('post', '/mesas', admin).send({ nombre: 'mesa 4' });
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('nombre-en-uso');
});

test('Código QR regenerado', async () => {
  const res = await caso.autorizar('post', `/mesas/${caso.mesa.id}/token`, admin);
  expect(res.status).toBe(200);
  expect(res.body.token).not.toBe(caso.mesa.token);
  const viejo = await caso.autorizar('get', '/mesa', caso.mesa.token);
  const pedido = await caso
    .autorizar('post', '/pedidos', caso.mesa.token)
    .set('Idempotency-Key', randomUUID())
    .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas: [caso.lineaTorta] });
  for (const solicitada of [viejo, pedido]) {
    expect(solicitada.status).toBe(401);
    expect(solicitada.body.codigo).toBe('mesa-no-valida');
  }
  expect((await caso.autorizar('get', '/mesa', res.body.token)).body.nombre).toBe('Mesa 4');
});

test('Mesa desactivada', async () => {
  const cambiar = (activa: boolean) =>
    caso.autorizar('patch', `/mesas/${caso.mesa.id}`, admin).send({ activa });
  expect((await cambiar(false)).status).toBe(200);
  expect((await caso.autorizar('get', '/mesa', caso.mesa.token)).status).toBe(401);
  expect((await cambiar(true)).status).toBe(200);
  expect((await caso.autorizar('get', '/mesa', caso.mesa.token)).status).toBe(200);
});
