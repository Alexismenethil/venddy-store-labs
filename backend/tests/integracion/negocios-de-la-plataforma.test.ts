import { randomUUID } from 'node:crypto';
import { RepositorioDeEstacionesPrisma } from '../../src/modulos/pedidos/infraestructura/repositorio-de-estaciones.prisma';
import { hoyEnLima, sumarMeses } from '../../src/modulos/plataforma/dominio/vigencia';
import { crearNegocio, subdominioDePrueba } from '../ayuda/negocios-de-prueba';
import { entornoDePlataforma, PLATAFORMA } from '../ayuda/plataforma-de-prueba';
import { esperarProblema } from '../ayuda/problema';

const entorno = entornoDePlataforma();
const NEGOCIOS = `${PLATAFORMA}/negocios`;
const PIN = '482913';
const usados = new Set<string>();
let api: ReturnType<typeof entorno.cliente>;
let operador: string;

beforeAll(async () => {
  api = entorno.cliente();
  const sesion = await entorno.ingresar(api);
  expect(sesion.status).toBe(201);
  operador = `Bearer ${sesion.body.token}`;
});

afterEach(async () => {
  jest.restoreAllMocks();
  await entorno
    .propietario()
    .query('delete from negocios where subdominio = any($1::varchar[])', [[...usados]]);
  usados.clear();
});

function subdominio(base: string) {
  const valor = subdominioDePrueba(base);
  usados.add(valor);
  return valor;
}

function crear(subdominio: string, pin = PIN) {
  return api
    .post(NEGOCIOS)
    .set('Authorization', operador)
    .send({
      nombre: 'La Esquina',
      tipo: 'restaurante',
      subdominio,
      administrador: { nombre: 'Rosa', pin },
    });
}

function cambiar(id: string, cambio: { estado?: string; pagadoHasta?: string }) {
  return api.patch(`${NEGOCIOS}/${id}`).set('Authorization', operador).send(cambio);
}

async function alta(base = 'la-esquina') {
  const respuesta = await crear(subdominio(base));
  expect(respuesta.status).toBe(201);
  const { negocio, administrador } = respuesta.body;
  const ruta = `/api/v1/negocios/${negocio.subdominio}`;
  const ingresar = () =>
    api.post(`${ruta}/sesiones`).send({ personalId: administrador.id, pin: PIN });
  return { negocio, administrador, ruta, ingresar };
}

async function ficha(valor: string) {
  const { rows } = await entorno
    .propietario()
    .query('select id, nombre, estado, pagado_hasta::text from negocios where subdominio = $1', [
      valor,
    ]);
  return rows[0];
}

async function contarPersonal(id: string): Promise<number> {
  const { rows } = await entorno
    .propietario()
    .query<{ total: number }>('select count(*)::int as total from personal where negocio_id = $1', [
      id,
    ]);
  return rows[0]?.total ?? 0;
}

async function negocioConPago(
  base: string,
  dias: number,
  estado: 'activo' | 'suspendido' = 'activo',
) {
  const id = await crearNegocio(entorno.propietario(), { subdominio: subdominio(base), estado });
  await entorno
    .propietario()
    .query(
      "update negocios set pagado_hasta = (now() at time zone 'America/Lima')::date + $1::int where id = $2",
      [dias, id],
    );
  return id;
}

test('Lista de negocios de la plataforma', async () => {
  const dulce = await negocioConPago('dulce-portal', 20);
  const cafe = await negocioConPago('cafe-alameda', -6);
  const cerrado = await negocioConPago('cerrado-temporal', -6, 'suspendido');
  const respuesta = await api.get(NEGOCIOS).set('Authorization', operador);
  expect(respuesta.status).toBe(200);
  const negocios = respuesta.body.negocios as { id: string; estado: string; vigencia: string }[];
  const preparados = negocios.filter(({ id }) => [dulce, cafe, cerrado].includes(id));
  expect(preparados.map(({ id, estado, vigencia }) => [id, estado, vigencia])).toEqual([
    [cafe, 'activo', 'vencido'],
    [dulce, 'activo', 'al-dia'],
    [cerrado, 'suspendido', 'vencido'],
  ]);
  const activos = negocios.filter(({ estado }) => estado === 'activo');
  expect(respuesta.body.resumen).toEqual({
    activos: activos.length,
    porCobrar: activos.filter(({ vigencia }) => vigencia !== 'al-dia').length,
    suspendidos: negocios.length - activos.length,
  });
  expect(Object.keys(preparados[0] ?? {}).sort()).toEqual([
    'correoDelDueno',
    'creadoEn',
    'estado',
    'id',
    'nombre',
    'pagadoHasta',
    'subdominio',
    'tipo',
    'vigencia',
  ]);
});

test('Alta de un negocio', async () => {
  const { negocio, administrador, ruta, ingresar } = await alta();
  expect(negocio).toMatchObject({
    nombre: 'La Esquina',
    tipo: 'restaurante',
    estado: 'activo',
    pagadoHasta: sumarMeses(hoyEnLima(new Date(negocio.creadoEn)), 1),
    vigencia: 'al-dia',
  });
  expect(administrador).toEqual({ id: expect.any(String), nombre: 'Rosa', rol: 'administrador' });
  const sesion = await ingresar();
  expect(sesion.status).toBe(201);
  const estaciones = await api
    .get(`${ruta}/estaciones`)
    .set('Authorization', `Bearer ${sesion.body.token}`);
  expect(estaciones.status).toBe(200);
  expect(estaciones.body.estaciones).toEqual([
    expect.objectContaining({ nombre: 'Cocina', orden: 0 }),
  ]);
  const carta = await api.get(`${ruta}/carta`);
  expect(carta.status).toBe(200);
  expect(carta.body).toMatchObject({ secciones: [], tema: { formaDeFoto: 'redondeada' } });
});

test('Alta interrumpida sin restos', async () => {
  const valor = subdominio('sin-cocina');
  const fallo = jest
    .spyOn(RepositorioDeEstacionesPrisma.prototype, 'crear')
    .mockRejectedValueOnce(new Error('La estación no pudo crearse'));
  esperarProblema(await crear(valor), 500, 'error-interno');
  const id = fallo.mock.calls[0]?.[1];
  if (!id) throw new Error('No se intentó crear la estación.');
  expect(await ficha(valor)).toBeUndefined();
  expect(await contarPersonal(id)).toBe(0);
  expect((await crear(valor)).status).toBe(201);
});

test('Subdominio ocupado', async () => {
  const valor = subdominio('cerrado-temporal');
  const id = await crearNegocio(entorno.propietario(), {
    subdominio: valor,
    nombre: 'Cerrado',
    estado: 'suspendido',
  });
  esperarProblema(await crear(valor), 409, 'subdominio-ocupado');
  expect(await ficha(valor)).toMatchObject({ id, nombre: 'Cerrado', estado: 'suspendido' });
  expect(await contarPersonal(id)).toBe(0);
});

test('Altas simultáneas con el mismo subdominio', async () => {
  const valor = subdominio('doble-alta');
  const respuestas = await Promise.all([crear(valor), crear(valor)]);
  expect(respuestas.map(({ status }) => status).sort()).toEqual([201, 409]);
  const conflicto = respuestas.find(({ status }) => status === 409);
  if (!conflicto) throw new Error('Falta el conflicto de subdominio.');
  esperarProblema(conflicto, 409, 'subdominio-ocupado');
  const { rows } = await entorno
    .propietario()
    .query('select id from negocios where subdominio = $1', [valor]);
  expect(rows).toHaveLength(1);
  expect(await contarPersonal(rows[0].id)).toBe(1);
});

test('Alta con subdominio reservado', async () => {
  for (const valor of ['plataforma', 'www']) {
    esperarProblema(await crear(valor), 422, 'subdominio-reservado');
    expect(await ficha(valor)).toBeUndefined();
  }
});

test('Alta con PIN simple', async () => {
  const valor = subdominio('pin-simple');
  esperarProblema(await crear(valor, '123456'), 422, 'pin-demasiado-simple');
  expect(await ficha(valor)).toBeUndefined();
});

test('Suspensión de un negocio', async () => {
  const { negocio, ruta, ingresar } = await alta();
  const sesion = await ingresar();
  const cabecera = `Bearer ${sesion.body.token}`;
  expect(sesion.status).toBe(201);
  expect((await api.get(`${ruta}/sesion`).set('Authorization', cabecera)).status).toBe(200);
  const suspendido = await cambiar(negocio.id, { estado: 'suspendido' });
  expect(suspendido.status).toBe(200);
  expect(suspendido.body.estado).toBe('suspendido');
  esperarProblema(await api.get(`${ruta}/carta`), 404, 'negocio-no-encontrado');
  esperarProblema(await ingresar(), 404, 'negocio-no-encontrado');
  esperarProblema(
    await api.get(`${ruta}/sesion`).set('Authorization', cabecera),
    401,
    'sesion-no-valida',
  );
});

test('Negocio desconocido en la plataforma', async () => {
  esperarProblema(
    await cambiar(randomUUID(), { estado: 'suspendido' }),
    404,
    'negocio-no-encontrado',
  );
});

test('Reactivación de un negocio', async () => {
  const { negocio, ruta, ingresar } = await alta();
  const sesion = await ingresar();
  expect(sesion.status).toBe(201);
  expect((await cambiar(negocio.id, { estado: 'suspendido' })).status).toBe(200);
  const activar = () => cambiar(negocio.id, { estado: 'activo' });
  const primera = await activar();
  const segunda = await activar();
  expect(primera.status).toBe(200);
  expect(primera.body.estado).toBe('activo');
  expect(segunda.status).toBe(200);
  expect(segunda.body).toEqual(primera.body);
  expect((await api.get(`${ruta}/carta`)).status).toBe(200);
  const vieja = await api.get(`${ruta}/sesion`).set('Authorization', `Bearer ${sesion.body.token}`);
  esperarProblema(vieja, 401, 'sesion-no-valida');
  expect((await ingresar()).status).toBe(201);
});

test('Mes pagado registrado', async () => {
  const id = await negocioConPago('cafe-alameda', -6);
  const pagadoHasta = sumarMeses(hoyEnLima(new Date()), 1);
  const primera = await cambiar(id, { pagadoHasta });
  expect(primera.status).toBe(200);
  expect(primera.body).toMatchObject({ pagadoHasta, vigencia: 'al-dia' });
  const segunda = await cambiar(id, { pagadoHasta });
  expect(segunda.status).toBe(200);
  expect(segunda.body).toEqual(primera.body);
});

test('Fecha de pago fuera de rango', async () => {
  const { negocio } = await alta();
  const hoy = new Date(`${hoyEnLima(new Date(negocio.creadoEn))}T00:00:00Z`);
  for (const dias of [-1, 400]) {
    const fecha = new Date(hoy.getTime() + dias * 86_400_000).toISOString().slice(0, 10);
    esperarProblema(await cambiar(negocio.id, { pagadoHasta: fecha }), 422, 'vigencia-no-valida');
  }
  expect((await ficha(negocio.subdominio)).pagado_hasta).toBe(negocio.pagadoHasta);
});
