import { randomUUID } from 'node:crypto';
import { leerConfiguracion } from '../../src/compartido/infraestructura/configuracion';
import { verificadorDeClientes } from '../../src/modulos/fidelidad/fidelidad.modulo';
import { CLIENTE_DE_GOOGLE, googleDePrueba } from '../ayuda/google-de-prueba';
import { enContexto } from '../ayuda/negocios-de-prueba';
import { entornoDePersonal } from '../ayuda/personal-de-prueba';

const google = googleDePrueba();
const entorno = entornoDePersonal({ verificadorDeClientes: google.verificador() });
const apagado = entornoDePersonal({ verificadorDeClientes: null });
type Caso = Awaited<ReturnType<typeof entorno.crear>>;

const local = (correo: string, nombre: string) =>
  `local.${Buffer.from(JSON.stringify({ correo, nombre })).toString('base64url')}`;

function ingresar(caso: Caso, credencial = google.credencial()) {
  return caso.cliente.post(`${caso.ruta}/clientes/sesion`).send({ credencial });
}

async function sesion(caso: Caso, credencial = google.credencial()) {
  const respuesta = await ingresar(caso, credencial);
  expect(respuesta.status).toBe(201);
  return respuesta.body.token as string;
}

function pedir(caso: Caso, cuenta?: string, nombre = 'Valeria') {
  const peticion = caso.cliente
    .post(`${caso.ruta}/pedidos`)
    .set('Authorization', `Bearer ${caso.mesa.token}`)
    .set('Idempotency-Key', randomUUID());
  if (cuenta) peticion.set('Sesion-De-Cliente', cuenta);
  return peticion.send({ cliente: { nombre }, consumo: 'mesa', lineas: [caso.lineaTorta] });
}

const conCuenta = (caso: Caso, token: string, ruta = '/clientes/sesion') =>
  caso.cliente.get(`${caso.ruta}${ruta}`).set('Authorization', `Bearer ${token}`);

const filas = (caso: Caso, sql: string) =>
  enContexto(
    caso.propietario,
    caso.negocioId,
    async (db) => (await db.query(sql, [caso.negocioId])).rows,
  );

test('Acceso con Google configurado', async () => {
  const caso = await entorno.crear();
  const respuesta = await caso.cliente.get(`${caso.ruta}/clientes/acceso`);
  expect(respuesta.status).toBe(200);
  expect(respuesta.body).toEqual({ proveedor: 'google', clienteId: CLIENTE_DE_GOOGLE });
  expect(verificadorDeClientes({ googleClientId: CLIENTE_DE_GOOGLE })?.proveedor).toBe('google');
});

test('Cuentas apagadas en producción sin Google', async () => {
  const caso = await apagado.crear();
  const acceso = await caso.cliente.get(`${caso.ruta}/clientes/acceso`);
  expect(acceso.body).toEqual({ proveedor: null });
  const ingreso = await ingresar(caso, local('valeria@correo.test', 'Valeria'));
  expect(ingreso.status).toBe(503);
  expect(ingreso.body.codigo).toBe('cuentas-no-disponibles');

  const produccion = leerConfiguracion({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://venddy:clave@localhost:5432/venddy',
    SECRETO_DE_SEGUIMIENTO: 's'.repeat(40),
  });
  expect(produccion.cuentasLocales).toBe(false);
  expect(verificadorDeClientes(produccion)).toBeNull();
  expect(verificadorDeClientes({ cuentasLocales: true })?.proveedor).toBe('local');
});

test('Ingreso con Google', async () => {
  const caso = await entorno.crear();
  const respuesta = await ingresar(caso);
  expect(respuesta.status).toBe(201);
  expect(respuesta.body).toMatchObject({
    token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
    cliente: { nombre: 'Valeria Ríos', correo: 'valeria.rios@example.com' },
  });
  const dias = (Date.parse(respuesta.body.venceEn) - Date.now()) / 86_400_000;
  expect(Math.round(dias)).toBe(30);
  expect(await filas(caso, 'select proveedor, sujeto from clientes where negocio_id = $1')).toEqual(
    [{ proveedor: 'google', sujeto: '109876543210' }],
  );
  const [guardada] = await filas(
    caso,
    'select token_resumen from sesiones_de_cliente where negocio_id = $1',
  );
  expect(guardada.token_resumen).toMatch(/^[0-9a-f]{64}$/);
  expect(guardada.token_resumen).not.toBe(respuesta.body.token);
});

test('Credencial de Google rechazada', async () => {
  const caso = await entorno.crear();
  const ahora = Math.floor(Date.now() / 1000);
  const credenciales = [
    google.credencial({ aud: 'otra.apps.googleusercontent.com' }),
    google.credencial({ exp: ahora - 600 }),
    google.credencial({}, { alterar: true }),
    google.credencial({ email_verified: false }),
    google.credencial({ iss: 'https://otro-emisor.example' }),
    google.credencial({}, { kid: 'llave-desconocida' }),
    google.credencial({}, { alg: 'none' }),
    'no.es.una-credencial',
  ];
  for (const credencial of credenciales) {
    const respuesta = await ingresar(caso, credencial);
    expect(respuesta.status).toBe(401);
    expect(respuesta.body.codigo).toBe('credencial-no-valida');
  }
  expect(await filas(caso, 'select id from clientes where negocio_id = $1')).toEqual([]);
  expect(await filas(caso, 'select id from sesiones_de_cliente where negocio_id = $1')).toEqual([]);
});

test('Cliente que vuelve', async () => {
  const caso = await entorno.crear();
  const primero = await ingresar(caso);
  const segundo = await ingresar(
    caso,
    google.credencial({ picture: 'https://lh3.googleusercontent.com/a/nueva' }),
  );
  expect(segundo.body.cliente.id).toBe(primero.body.cliente.id);
  expect(segundo.body.cliente.foto).toBe('https://lh3.googleusercontent.com/a/nueva');
  const [cliente] = await filas(
    caso,
    'select count(*)::int as total, bool_and(ultimo_ingreso_en > registrado_en) as volvio from clientes where negocio_id = $1',
  );
  expect(cliente).toEqual({ total: 1, volvio: true });
});

test('Misma cuenta en otro negocio', async () => {
  const dulce = await entorno.crear();
  const alameda = await entorno.crear();
  const enDulce = await sesion(dulce);
  expect((await pedir(dulce, enDulce)).status).toBe(201);
  const enAlameda = await ingresar(alameda);
  expect(enAlameda.status).toBe(201);
  const [enDulceCliente] = await filas(dulce, 'select id from clientes where negocio_id = $1');
  expect(enAlameda.body.cliente.id).not.toBe(enDulceCliente.id);
  const historial = await conCuenta(alameda, enAlameda.body.token, '/clientes/sesion/pedidos');
  expect(historial.body.pedidos).toEqual([]);
});

test('Sesión del cliente vigente', async () => {
  const caso = await entorno.crear();
  const token = await sesion(caso);
  const respuesta = await conCuenta(caso, token);
  expect(respuesta.status).toBe(200);
  expect(respuesta.headers['cache-control']).toBe('no-store');
  expect(respuesta.body).toMatchObject({
    cliente: { nombre: 'Valeria Ríos', correo: 'valeria.rios@example.com' },
    venceEn: expect.any(String),
  });
});

test('Sesión del cliente cerrada', async () => {
  const caso = await entorno.crear();
  const token = await sesion(caso);
  const cierre = await caso.cliente
    .delete(`${caso.ruta}/clientes/sesion`)
    .set('Authorization', `Bearer ${token}`);
  expect(cierre.status).toBe(204);
  const consulta = await conCuenta(caso, token);
  expect(consulta.status).toBe(401);
  expect(consulta.body.codigo).toBe('sesion-no-valida');
  const repetido = await caso.cliente
    .delete(`${caso.ruta}/clientes/sesion`)
    .set('Authorization', `Bearer ${token}`);
  expect(repetido.status).toBe(401);
  expect((await conCuenta(caso, '', '/clientes/sesion/pedidos')).status).toBe(401);
});

test('Sesión de cliente de otro negocio', async () => {
  const dulce = await entorno.crear();
  const alameda = await entorno.crear();
  const token = await sesion(dulce);
  const respuesta = await conCuenta(alameda, token);
  expect(respuesta.status).toBe(401);
  expect(respuesta.body.codigo).toBe('sesion-no-valida');
});

test('Historial del cliente', async () => {
  const caso = await entorno.crear();
  const valeria = await sesion(caso);
  const diego = await sesion(
    caso,
    google.credencial({ sub: '2002', email: 'diego@example.com', name: 'Diego' }),
  );
  const primero = await pedir(caso, valeria);
  const segundo = await pedir(caso, valeria);
  await pedir(caso, diego, 'Diego');
  const respuesta = await conCuenta(caso, valeria, '/clientes/sesion/pedidos');
  expect(respuesta.status).toBe(200);
  expect(respuesta.body.pedidos.map(({ id }: { id: string }) => id)).toEqual([
    segundo.body.id,
    primero.body.id,
  ]);
  expect(respuesta.body.pedidos[0]).toMatchObject({
    estado: 'recibido',
    consumo: 'mesa',
    mesa: 'Mesa 4',
    totalCentimos: 1200,
    lineas: [{ producto: 'Torta de chocolate', tamano: 'Tajada', cantidad: 1 }],
    seguimiento: segundo.body.seguimiento,
  });
});

test('Pedido en la cuenta del cliente', async () => {
  const caso = await entorno.crear();
  const token = await sesion(caso);
  const pedido = await pedir(caso, token, 'Vale');
  expect(pedido.status).toBe(201);
  const [fila] = await filas(
    caso,
    'select cliente_id, cliente_nombre from pedidos where negocio_id = $1',
  );
  const [cliente] = await filas(caso, 'select id from clientes where negocio_id = $1');
  expect(fila).toEqual({ cliente_id: cliente.id, cliente_nombre: 'Vale' });
  const historial = await conCuenta(caso, token, '/clientes/sesion/pedidos');
  expect(historial.body.pedidos).toHaveLength(1);
});

test('Sesión vencida al pedir', async () => {
  const caso = await entorno.crear();
  const token = await sesion(caso);
  await filas(
    caso,
    "update sesiones_de_cliente set vence_en = now() - interval '1 minute' where negocio_id = $1",
  );
  const pedido = await pedir(caso, token, 'Valeria');
  expect(pedido.status).toBe(201);
  expect(pedido.body.cliente).toEqual({ nombre: 'Valeria' });
  expect(await filas(caso, 'select cliente_id from pedidos where negocio_id = $1')).toEqual([
    { cliente_id: null },
  ]);
});
