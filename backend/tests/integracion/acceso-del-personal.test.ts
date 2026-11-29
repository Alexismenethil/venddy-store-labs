import { createHash, randomUUID } from 'node:crypto';
import { capturarBitacora } from '../ayuda/app-de-prueba';
import { entornoDePersonal } from '../ayuda/personal-de-prueba';

const entorno = entornoDePersonal();
let caso: Awaited<ReturnType<typeof entorno.crear>>;
beforeEach(async () => {
  caso = await entorno.crear();
});

test('Personal para el ingreso', async () => {
  const res = await caso.autorizar('get', '/acceso');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({
    personal: [
      { id: caso.ana, nombre: 'Ana' },
      { id: caso.luis, nombre: 'Luis' },
    ],
  });
});

test('Ingreso con PIN', async () => {
  const antes = Date.now();
  const res = await caso.ingresar();
  expect(res.status).toBe(201);
  expect(res.body.persona).toEqual({ id: caso.ana, nombre: 'Ana', rol: 'administrador' });
  expect(res.body.token).toMatch(/^[\w-]{43}$/);
  const duracion = Date.parse(res.body.venceEn) - antes;
  expect(duracion).toBeGreaterThanOrEqual(43_200_000);
  expect(duracion).toBeLessThan(43_205_000);
});

test('PIN incorrecto', async () => {
  const a = await caso.ingresar(caso.luis, '000001');
  const b = await caso.ingresar(caso.rosa);
  const c = await caso.ingresar(randomUUID());
  for (const res of [a, b, c]) {
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ ...a.body, idSolicitud: res.body.idSolicitud });
    expect(res.body.codigo).toBe('credenciales-no-validas');
  }
});

test('Sesión guardada como resumen', async () => {
  const token = await caso.token();
  const { rows } = await caso.propietario.query(
    'select * from sesiones_de_personal where personal_id = $1',
    [caso.ana],
  );
  expect(rows[0]?.token_resumen).toBe(createHash('sha256').update(token).digest('hex'));
  expect(JSON.stringify(rows)).not.toContain(token);
});

test('Sesión vencida', async () => {
  const token = await caso.token();
  await caso.propietario.query(
    "update sesiones_de_personal set vence_en = now() - interval '1 minute' where personal_id = $1",
    [caso.ana],
  );
  const res = await caso.autorizar('get', '/sesion', token);
  expect(res.status).toBe(401);
  expect(res.body.codigo).toBe('sesion-no-valida');
});

test('Sesión de otro negocio', async () => {
  const vecino = await entorno.crear();
  const res = await caso.autorizar('get', '/sesion', await vecino.token());
  expect(res.status).toBe(401);
  expect(res.body.codigo).toBe('sesion-no-valida');
});

test('Sesión sin token', async () => {
  const res = await caso.autorizar('get', '/mesas');
  expect(res.status).toBe(401);
  expect(res.body.codigo).toBe('sesion-no-valida');
});

test('Cierre de sesión', async () => {
  const token = await caso.token(caso.luis);
  expect((await caso.autorizar('delete', '/sesion', token)).status).toBe(204);
  expect((await caso.autorizar('get', '/sesion', token)).body.codigo).toBe('sesion-no-valida');
});

test('Bloqueo tras cinco intentos', async () => {
  for (let i = 0; i < 5; i++) expect((await caso.ingresar(caso.luis, '000001')).status).toBe(401);
  const res = await caso.ingresar(caso.luis);
  expect(res.status).toBe(429);
  expect(res.body.codigo).toBe('acceso-bloqueado');
  expect(Number(res.headers['retry-after'])).toBeLessThanOrEqual(900);
  expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
});

test('Intentos fallidos en paralelo', async () => {
  const respuestas = await Promise.all(
    Array.from({ length: 10 }, () => caso.ingresar(caso.luis, '000001')),
  );
  expect(respuestas.every(({ status }) => status === 401 || status === 429)).toBe(true);
  expect((await caso.ingresar(caso.luis)).status).toBe(429);
  const { rows } = await caso.propietario.query(
    'select intentos_fallidos from personal where id=$1',
    [caso.luis],
  );
  expect(rows[0].intentos_fallidos).toBe(10);
});

test('restablece el contador al ingresar y al vencer el bloqueo', async () => {
  await caso.ingresar(caso.luis, '000001');
  await caso.token(caso.luis);
  const obtenerIntentos = async () =>
    (
      await caso.propietario.query('select intentos_fallidos from personal where id=$1', [
        caso.luis,
      ])
    ).rows[0].intentos_fallidos;
  expect(await obtenerIntentos()).toBe(0);
  await caso.propietario.query(
    "update personal set intentos_fallidos=5,bloqueado_hasta=now()-interval '1 minute' where id=$1",
    [caso.luis],
  );
  expect((await caso.ingresar(caso.luis, '000001')).status).toBe(401);
  expect(await obtenerIntentos()).toBe(1);
});

test('limita los ingresos por IP y mantiene el PIN y el token fuera de la bitácora', async () => {
  const { bitacora, lineas } = capturarBitacora();
  const captura = await entorno.crear(bitacora);
  const token = await captura.token();
  expect((await captura.autorizar('get', '/sesion', token)).status).toBe(200);
  for (let i = 0; i < 19; i++) {
    expect((await captura.ingresar(randomUUID(), '582941')).status).toBe(401);
  }
  const limitado = await captura.ingresar(randomUUID(), '582941');
  expect(limitado.status).toBe(429);
  expect(limitado.body.codigo).toBe('demasiadas-solicitudes');
  const registro = lineas.join('');
  expect(registro).toContain('[censurado]');
  expect(registro).not.toContain('582941');
  expect(registro).not.toContain(captura.pin);
  expect(registro).not.toContain(token);
});
