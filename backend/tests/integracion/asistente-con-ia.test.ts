import { randomUUID } from 'node:crypto';
import { ModeloDeDemostracion } from '../../src/modulos/asistente/infraestructura/modelo-de-demostracion';
import { enContexto, subdominioDePrueba } from '../ayuda/negocios-de-prueba';
import { entornoDePersonal } from '../ayuda/personal-de-prueba';
import { entornoDePlataforma, LUCIA, PLATAFORMA } from '../ayuda/plataforma-de-prueba';
import { esperarProblema } from '../ayuda/problema';
import { hoy as hoyEnLima } from '../ayuda/reportes-de-prueba';

const ALTAS = '/api/v1/altas';
const PIN = '482913';
const modeloDeLenguaje = new ModeloDeDemostracion();
const plataforma = entornoDePlataforma();
const personal = entornoDePersonal({ modeloDeLenguaje });
const subdominios = new Set<string>();
const ambitos = new Set<string>();
let api: ReturnType<typeof plataforma.cliente>;

beforeAll(() => {
  api = plataforma.cliente({ modeloDeLenguaje });
});

afterEach(async () => {
  const propietario = plataforma.propietario();
  await propietario.query('delete from negocios where subdominio = any($1::varchar[])', [
    [...subdominios],
  ]);
  await propietario.query('delete from consumos_de_ia where ambito = any($1::varchar[])', [
    [...ambitos, `operador:${LUCIA.correo}`],
  ]);
  subdominios.clear();
  ambitos.clear();
});

function cuenta() {
  const correo = `dueno-${randomUUID().slice(0, 8)}@venddy.test`;
  ambitos.add(`alta:${correo}`);
  const datos = Buffer.from(JSON.stringify({ correo, nombre: 'Sofía Rojas' })).toString(
    'base64url',
  );
  return { correo, autorizacion: `Bearer local.${datos}` };
}

async function proponer(autorizacion: string) {
  const respuesta = await api
    .post(`${ALTAS}/propuestas`)
    .set('Authorization', autorizacion)
    .send({ descripcion: 'Cafetería de especialidad con postres caseros en Barranco' });
  expect(respuesta.status).toBe(200);
  return respuesta.body;
}

function alta(
  autorizacion: string,
  propuesta: { nombre: string; tipo: string; paleta: string; secciones: unknown[] },
) {
  const subdominio = subdominioDePrueba('alta-propia');
  subdominios.add(subdominio);
  return api
    .post(ALTAS)
    .set('Authorization', autorizacion)
    .send({
      nombre: propuesta.nombre,
      subdominio,
      tipo: propuesta.tipo,
      administrador: { nombre: 'Sofía Rojas', pin: PIN },
      carta: { paleta: propuesta.paleta, secciones: propuesta.secciones },
    });
}

test('Alta propia con carta inicial', async () => {
  const { correo, autorizacion } = cuenta();
  const { propuesta, cupo } = await proponer(autorizacion);
  expect(cupo).toEqual({ usadas: 1, limite: 5, quedan: 4 });

  const creado = await alta(autorizacion, propuesta);

  expect(creado.status).toBe(201);
  const { subdominio } = creado.body.negocio;
  const carta = await api.get(`/api/v1/negocios/${subdominio}/carta`);
  expect(carta.status).toBe(200);
  expect(carta.body.tema.paleta).toBe(propuesta.paleta);
  expect(carta.body.secciones.map(({ nombre }: { nombre: string }) => nombre)).toEqual(
    propuesta.secciones.map(({ nombre }: { nombre: string }) => nombre),
  );
  const estado = await api.get(`${ALTAS}/asistente`).set('Authorization', autorizacion);
  expect(estado.body).toEqual({
    disponible: true,
    cupo: { usadas: 1, limite: 5, quedan: 4 },
    negocio: { nombre: propuesta.nombre, subdominio },
  });
  const sesion = await plataforma.ingresar(api);
  const lista = await api
    .get(`${PLATAFORMA}/negocios`)
    .set('Authorization', `Bearer ${sesion.body.token}`);
  expect(
    lista.body.negocios.find(
      (negocio: { subdominio: string }) => negocio.subdominio === subdominio,
    ),
  ).toMatchObject({ correoDelDueno: correo, estado: 'activo' });
});

test('Una cuenta, un negocio', async () => {
  const { autorizacion } = cuenta();
  const { propuesta } = await proponer(autorizacion);
  expect((await alta(autorizacion, propuesta)).status).toBe(201);

  esperarProblema(await alta(autorizacion, propuesta), 409, 'alta-ya-registrada');
  esperarProblema(
    await api.get(`${ALTAS}/asistente`).set('Authorization', 'Bearer local.no-es-valida'),
    401,
    'credencial-no-valida',
  );
});

test('Propuesta para el operador', async () => {
  const sesion = await plataforma.ingresar(api);
  const operador = `Bearer ${sesion.body.token}`;
  const antes = await api.get(`${PLATAFORMA}/asistente`).set('Authorization', operador);
  expect(antes.body).toMatchObject({ disponible: true, cupo: { limite: 50 } });

  const respuesta = await api
    .post(`${PLATAFORMA}/propuestas`)
    .set('Authorization', operador)
    .send({ descripcion: 'Cafetería pequeña con sánguches y jugos' });

  expect(respuesta.status).toBe(200);
  expect(respuesta.body.propuesta.subdominio).toMatch(/^cafe-aurora(-\d)?$/);
  expect(respuesta.body.cupo.usadas).toBe(antes.body.cupo.usadas + 1);
  esperarProblema(
    await api.post(`${PLATAFORMA}/propuestas`).set('Authorization', operador).send({
      descripcion: 'corto',
    }),
    400,
    'solicitud-invalida',
  );
});

test('Plato de portada elegido', async () => {
  const local = await personal.crear();
  const token = await local.token();
  await enContexto(local.propietario, local.negocioId, (db) =>
    db.query("update productos set foto = 'https://fotos.test/torta.webp' where id = $1", [
      local.torta,
    ]),
  );

  const elegido = await local
    .autorizar('put', '/catalogo/tema/portada', token)
    .send({ productoId: local.torta });

  expect(elegido.status).toBe(200);
  expect(elegido.body.platoDePortada).toBe(local.torta);
  const carta = await local.cliente.get(`/api/v1/negocios/${local.subdominio}/carta`);
  expect(carta.body.platoDePortada).toBe(local.torta);
  esperarProblema(
    await local
      .autorizar('put', '/catalogo/tema/portada', token)
      .send({ productoId: local.lineaCopa.productoId }),
    422,
    'portada-sin-foto',
  );
  const quitado = await local
    .autorizar('put', '/catalogo/tema/portada', token)
    .send({ productoId: null });
  expect(quitado.body.platoDePortada).toBeNull();
});

test('Lectura con IA desde Reportes', async () => {
  const local = await personal.crear();
  ambitos.add(`negocio:${local.negocioId}`);
  const token = await local.token();

  const estado = await local.autorizar('get', '/reportes/lectura', token);
  expect(estado.body).toEqual({ disponible: true, cupo: { usadas: 0, limite: 20, quedan: 20 } });
  const hoy = hoyEnLima();
  const lectura = await local
    .autorizar('post', '/reportes/lectura', token)
    .send({ desde: hoy, hasta: hoy });

  expect(lectura.status).toBe(200);
  expect(lectura.body.lectura.hallazgos.length).toBeGreaterThan(0);
  expect(lectura.body.cupo).toEqual({ usadas: 1, limite: 20, quedan: 19 });
  const caja = await local
    .autorizar('post', '/reportes/lectura', await local.token(local.luis))
    .send({ desde: hoy, hasta: hoy });
  expect(caja.status).toBe(403);
});
