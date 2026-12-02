import { randomUUID } from 'node:crypto';
import { enContexto } from '../ayuda/negocios-de-prueba';
import { entornoDePersonal } from '../ayuda/personal-de-prueba';

const entorno = entornoDePersonal();
type Caso = Awaited<ReturnType<typeof entorno.crear>>;

const credencial = (correo: string, nombre: string) =>
  `local.${Buffer.from(JSON.stringify({ correo, nombre })).toString('base64url')}`;

async function cuenta(caso: Caso, correo: string, nombre: string) {
  const respuesta = await caso.cliente
    .post(`${caso.ruta}/clientes/sesion`)
    .send({ credencial: credencial(correo, nombre) });
  expect(respuesta.status).toBe(201);
  return respuesta.body.token as string;
}

async function pedidos(caso: Caso, token: string, cantidad: number) {
  const ids: string[] = [];
  for (let i = 0; i < cantidad; i++) {
    const respuesta = await caso.cliente
      .post(`${caso.ruta}/pedidos`)
      .set('Authorization', `Bearer ${i % 2 ? caso.segundaMesa.token : caso.mesa.token}`)
      .set('Idempotency-Key', randomUUID())
      .set('Sesion-De-Cliente', token)
      .send({ cliente: { nombre: 'Cliente' }, consumo: 'llevar', lineas: [caso.lineaTorta] });
    expect(respuesta.status).toBe(201);
    ids.push(respuesta.body.id);
  }
  return ids;
}

async function clientes(caso: Caso, consulta = '') {
  const respuesta = await caso
    .autorizar('get', `/clientes${consulta}`, await caso.token())
    .expect('cache-control', 'no-store');
  expect(respuesta.status).toBe(200);
  return respuesta.body;
}

test('Clientes con sus pedidos', async () => {
  const caso = await entorno.crear();
  const valeria = await cuenta(caso, 'valeria@correo.test', 'Valeria Ríos');
  const diego = await cuenta(caso, 'diego@correo.test', 'Diego Paredes');
  const [anulado] = await pedidos(caso, valeria, 3);
  await pedidos(caso, diego, 1);
  await enContexto(caso.propietario, caso.negocioId, (db) =>
    db.query("update pedidos set estado = 'anulado' where id = $1", [anulado]),
  );
  const lista = await clientes(caso);
  expect(lista.resumen).toEqual({ total: 2, nuevos: 2, frecuentes: 0 });
  expect(lista.clientes.map(({ nombre }: { nombre: string }) => nombre)).toEqual([
    'Diego Paredes',
    'Valeria Ríos',
  ]);
  expect(lista.pagina).toEqual({ numero: 1, tamano: 20, total: 2, paginas: 1 });
  expect(lista.destacados.map(({ nombre }: { nombre: string }) => nombre)).toEqual([
    'Valeria Ríos',
    'Diego Paredes',
  ]);
  expect(lista.destacados[0]).toMatchObject({
    correo: 'valeria@correo.test',
    pedidos: 2,
    pedidosRecientes: 2,
    gastoCentimos: 2400,
    ultimoPedidoEn: expect.any(String),
    frecuente: false,
  });
});

test('Clientes sin permiso', async () => {
  const caso = await entorno.crear();
  const respuesta = await caso.autorizar('get', '/clientes', await caso.token(caso.luis));
  expect(respuesta.status).toBe(403);
  expect(respuesta.body.codigo).toBe('permiso-denegado');
});

test('Búsqueda de clientes', async () => {
  const caso = await entorno.crear();
  await cuenta(caso, 'valeria@correo.test', 'Valeria Ríos');
  await cuenta(caso, 'diego@correo.test', 'Diego Paredes');
  const lista = await clientes(caso, '?buscar=VALE');
  expect(lista.clientes.map(({ nombre }: { nombre: string }) => nombre)).toEqual(['Valeria Ríos']);
  expect(lista.resumen.total).toBe(2);
  const porCorreo = await clientes(caso, '?buscar=diego%40correo');
  expect(porCorreo.clientes).toHaveLength(1);
});

test('Cliente frecuente', async () => {
  const caso = await entorno.crear();
  const valeria = await cuenta(caso, 'valeria@correo.test', 'Valeria Ríos');
  const diego = await cuenta(caso, 'diego@correo.test', 'Diego Paredes');
  await pedidos(caso, valeria, 3);
  await pedidos(caso, diego, 2);
  const lista = await clientes(caso);
  expect(lista.resumen.frecuentes).toBe(1);
  expect(
    lista.destacados.map(({ nombre, frecuente }: { nombre: string; frecuente: boolean }) => [
      nombre,
      frecuente,
    ]),
  ).toEqual([
    ['Valeria Ríos', true],
    ['Diego Paredes', false],
  ]);
});

test('Clientes por páginas', async () => {
  const caso = await entorno.crear();
  await enContexto(caso.propietario, caso.negocioId, (db) =>
    db.query(
      `insert into clientes (negocio_id, proveedor, sujeto, correo, nombre, ultimo_ingreso_en)
       select $1, 'local', 'cliente-' || g, 'cliente' || g || '@correo.test', 'Cliente ' || g,
         now() - make_interval(mins => g)
       from generate_series(1, 25) as g`,
      [caso.negocioId],
    ),
  );
  const tercera = await clientes(caso, '?pagina=3&tamano=10');
  expect(tercera.pagina).toEqual({ numero: 3, tamano: 10, total: 25, paginas: 3 });
  expect(tercera.clientes.map(({ nombre }: { nombre: string }) => nombre)).toEqual([
    'Cliente 21',
    'Cliente 22',
    'Cliente 23',
    'Cliente 24',
    'Cliente 25',
  ]);
  const buscados = await clientes(caso, '?buscar=cliente2&tamano=2');
  expect(buscados.pagina).toEqual({ numero: 1, tamano: 2, total: 7, paginas: 4 });
});

test('Página de clientes no válida', async () => {
  const caso = await entorno.crear();
  for (const consulta of ['?pagina=0', '?tamano=51']) {
    const respuesta = await caso.autorizar('get', `/clientes${consulta}`, await caso.token());
    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('solicitud-invalida');
  }
});
