import type { Pool } from 'pg';
import request from 'supertest';
import { ConsultarSaludCasoUso } from '../../src/compartido/aplicacion/consultar-salud.caso-uso';
import { BaseDeDatosPostgres, crearPool } from '../../src/compartido/infraestructura/postgres';
import { bitacoraSilenciosa, crearAppDePrueba, VERSION_PUBLICADA } from '../ayuda/app-de-prueba';
import { URL_INACCESIBLE, URL_PRUEBAS_APP } from '../ayuda/entorno-de-pruebas';
import { esperarProblema } from '../ayuda/problema';

describe('Salud del servicio con PostgreSQL', () => {
  const disponible = crearPool(URL_PRUEBAS_APP, 2, bitacoraSilenciosa());
  const inaccesible = crearPool(URL_INACCESIBLE, 2, bitacoraSilenciosa());
  const appCon = (pool: Pool) =>
    crearAppDePrueba({
      consultarSalud: new ConsultarSaludCasoUso([new BaseDeDatosPostgres(pool)]),
    });

  afterAll(async () => {
    await Promise.all([disponible.end(), inaccesible.end()]);
  });

  test('Proceso activo', async () => {
    const respuesta = await request(appCon(disponible)).get('/salud/en-vivo');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ estado: 'en-vivo', version: VERSION_PUBLICADA });
  });

  test('En vivo sin depender de la base', async () => {
    const respuesta = await request(appCon(inaccesible)).get('/salud/en-vivo');

    expect(respuesta.status).toBe(200);
  });

  test('Base de datos disponible', async () => {
    const respuesta = await request(appCon(disponible)).get('/salud/listo');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      estado: 'listo',
      dependencias: { baseDeDatos: 'disponible' },
    });
  });

  test('Base de datos no disponible', async () => {
    const respuesta = await request(appCon(inaccesible)).get('/salud/listo');
    const cuerpo = JSON.stringify(respuesta.body);

    esperarProblema(respuesta, 503, 'servicio-no-disponible');
    for (const dato of ['postgresql://', 'clave-de-prueba', '127.0.0.1:1']) {
      expect(cuerpo).not.toContain(dato);
    }
  });
});
