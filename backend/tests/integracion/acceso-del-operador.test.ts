import { leerConfiguracion } from '../../src/compartido/infraestructura/configuracion';
import { RepositorioDeSesionesDeOperadorPrisma } from '../../src/modulos/plataforma/infraestructura/repositorio-de-sesiones-de-operador.prisma';
import { CLIENTE_DE_GOOGLE, googleDePrueba } from '../ayuda/google-de-prueba';
import { entornoDePersonal } from '../ayuda/personal-de-prueba';
import {
  entornoDePlataforma,
  LUCIA,
  PLATAFORMA,
  resumenDeToken,
} from '../ayuda/plataforma-de-prueba';
import { esperarProblema } from '../ayuda/problema';

const entorno = entornoDePlataforma();
const personal = entornoDePersonal();
const google = googleDePrueba();
const configuracion = {
  ...leerConfiguracion({ DATABASE_URL: 'postgresql://venddy_app:prueba@localhost/venddy_pruebas' }),
  operadoresDePlataforma: [LUCIA.correo],
};
const apiConGoogle = () => entorno.cliente({ verificadorDeClientes: google.verificador() });
const credencialDeLucia = () => google.credencial({ email: LUCIA.correo, name: LUCIA.nombre });
const SESION = `${PLATAFORMA}/sesion`;
const NEGOCIOS = `${PLATAFORMA}/negocios`;

afterEach(() => jest.restoreAllMocks());

async function tokenVigente() {
  const respuesta = await entorno.ingresar(entorno.cliente());
  expect(respuesta.status).toBe(201);
  return respuesta.body.token as string;
}

test('Acceso de la plataforma con Google', async () => {
  const api = entorno.cliente({
    configuracion: { ...configuracion, googleClientId: CLIENTE_DE_GOOGLE },
  });
  const respuesta = await api.get(`${PLATAFORMA}/acceso`);
  expect(respuesta.status).toBe(200);
  expect(respuesta.body).toEqual({ proveedor: 'google', clienteId: CLIENTE_DE_GOOGLE });
});

test('Plataforma apagada en producción sin Google', async () => {
  const produccion = leerConfiguracion({
    NODE_ENV: 'production',
    DATABASE_URL: configuracion.urlBaseDeDatos,
    SECRETO_DE_SEGUIMIENTO: configuracion.secretoDeSeguimiento,
    OPERADORES_DE_PLATAFORMA: LUCIA.correo,
  });
  const api = entorno.cliente({ configuracion: produccion });
  const acceso = await api.get(`${PLATAFORMA}/acceso`);
  expect(acceso.status).toBe(200);
  expect(acceso.body).toEqual({ proveedor: null });
  esperarProblema(await entorno.ingresar(api), 503, 'cuentas-no-disponibles');
});

test('Ingreso del operador con Google', async () => {
  const api = apiConGoogle();
  const antes = Date.now();
  const respuesta = await entorno.ingresar(api, credencialDeLucia());
  expect(respuesta.status).toBe(201);
  const { token, operador, venceEn } = respuesta.body;
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(operador).toEqual(LUCIA);
  const duracion = 12 * 60 * 60 * 1000;
  expect(Date.parse(venceEn)).toBeGreaterThanOrEqual(antes + duracion);
  expect(Date.parse(venceEn)).toBeLessThanOrEqual(Date.now() + duracion);
  const { rows } = await entorno
    .propietario()
    .query('select token_resumen from sesiones_de_operador where token_resumen in ($1, $2)', [
      resumenDeToken(token),
      token,
    ]);
  expect(rows).toEqual([{ token_resumen: resumenDeToken(token) }]);
  const consulta = await api.get(SESION).set('Authorization', `Bearer ${token}`);
  expect(consulta.status).toBe(200);
  expect(consulta.headers['cache-control']).toBe('no-store');
  expect(consulta.body).toEqual({ operador, venceEn });
});

test('Correo fuera de la lista de operadores', async () => {
  const crear = jest.spyOn(RepositorioDeSesionesDeOperadorPrisma.prototype, 'crear');
  const credencial = google.credencial({ email: 'valeria.rios@correo.test' });
  esperarProblema(
    await entorno.ingresar(apiConGoogle(), credencial),
    403,
    'operador-no-autorizado',
  );
  expect(crear).not.toHaveBeenCalled();
});

test('Credencial del operador rechazada', async () => {
  const api = apiConGoogle();
  const crear = jest.spyOn(RepositorioDeSesionesDeOperadorPrisma.prototype, 'crear');
  const credenciales = [
    google.credencial({ email: LUCIA.correo, exp: Math.floor(Date.now() / 1000) - 3600 }),
    google.credencial({ email: LUCIA.correo, aud: 'otra-audiencia' }),
    google.credencial({ email: LUCIA.correo }, { alterar: true }),
  ];
  for (const credencial of credenciales) {
    esperarProblema(await entorno.ingresar(api, credencial), 401, 'credencial-no-valida');
  }
  expect(crear).not.toHaveBeenCalled();
});

test('Sesión del operador cerrada', async () => {
  const api = entorno.cliente();
  const cabecera = `Bearer ${await tokenVigente()}`;
  const cierre = await api.delete(SESION).set('Authorization', cabecera);
  expect(cierre.status).toBe(204);
  esperarProblema(await api.get(NEGOCIOS).set('Authorization', cabecera), 401, 'sesion-no-valida');
});

test('Sesión del operador vencida', async () => {
  const token = await tokenVigente();
  await entorno
    .propietario()
    .query(
      "update sesiones_de_operador set vence_en = now() - interval '1 minute' where token_resumen = $1",
      [resumenDeToken(token)],
    );
  const respuesta = await entorno.cliente().get(NEGOCIOS).set('Authorization', `Bearer ${token}`);
  esperarProblema(respuesta, 401, 'sesion-no-valida');
});

test('Operador retirado de la lista', async () => {
  const token = await tokenVigente();
  const api = entorno.cliente({ configuracion: { ...configuracion, operadoresDePlataforma: [] } });
  esperarProblema(
    await api.get(NEGOCIOS).set('Authorization', `Bearer ${token}`),
    401,
    'sesion-no-valida',
  );
});

test('Sesión del personal en la plataforma', async () => {
  const negocio = await personal.crear();
  const respuesta = await negocio.cliente
    .get(NEGOCIOS)
    .set('Authorization', `Bearer ${await negocio.token()}`);
  esperarProblema(respuesta, 401, 'sesion-no-valida');
});
