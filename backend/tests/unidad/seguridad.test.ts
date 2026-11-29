import request from 'supertest';
import { esOrigenPermitido } from '../../src/compartido/presentacion/seguridad';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import { esperarProblema } from '../ayuda/problema';

const ORIGEN_WEB = 'http://localhost:3000';

const appConLimite = (limitePorMinuto: number) =>
  crearAppDePrueba({
    configuracion: {
      origenWeb: ORIGEN_WEB,
      limitePorMinuto,
      proxiesConfiables: 0,
      cartaTtlMs: 20_000,
      secretoDeSeguimiento: 'secreto-ficticio-para-pruebas-solamente',
      pedidosPorMinutoPorMesa: 10,
    },
  });

describe('Cabeceras de seguridad', () => {
  test('Respuesta con cabeceras seguras', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/salud/en-vivo');

    expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
    expect(respuesta.headers['x-powered-by']).toBeUndefined();
  });
});

describe('Orígenes permitidos', () => {
  test('Origen web permitido', async () => {
    const respuesta = await request(crearAppDePrueba())
      .get('/salud/en-vivo')
      .set('origin', ORIGEN_WEB);

    expect(respuesta.headers['access-control-allow-origin']).toBe(ORIGEN_WEB);
    expect(respuesta.headers['access-control-allow-credentials']).toBe('true');
  });

  test('Subdominio de un negocio permitido', async () => {
    const origen = 'http://cafe-central.localhost:3000';

    const respuesta = await request(crearAppDePrueba()).get('/salud/en-vivo').set('origin', origen);

    expect(respuesta.headers['access-control-allow-origin']).toBe(origen);
  });

  test('Origen ajeno rechazado', async () => {
    const respuesta = await request(crearAppDePrueba())
      .get('/salud/en-vivo')
      .set('origin', 'https://sitio-ajeno.example');

    expect(respuesta.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('rechaza otro protocolo, otro puerto, nombres parecidos y orígenes mal formados', () => {
    for (const origen of [
      'https://localhost:3000',
      'http://localhost:3001',
      'http://cafelocalhost:3000',
      'no-es-una-url',
    ]) {
      expect(esOrigenPermitido(origen, ORIGEN_WEB)).toBe(false);
    }
  });
});

describe('Límite de solicitudes por cliente', () => {
  test('Límite superado', async () => {
    const app = appConLimite(3);
    for (let intento = 0; intento < 3; intento++) {
      expect((await request(app).get('/api-docs/openapi.json')).status).toBe(200);
    }

    const respuesta = await request(app).get('/api-docs/openapi.json');

    esperarProblema(respuesta, 429, 'demasiadas-solicitudes');
    expect(Number(respuesta.headers['retry-after'])).toBeGreaterThan(0);
  });

  test('Salud fuera del límite', async () => {
    const app = appConLimite(3);

    for (let intento = 0; intento < 5; intento++) {
      expect((await request(app).get('/salud/en-vivo')).status).toBe(200);
    }
  });
});
