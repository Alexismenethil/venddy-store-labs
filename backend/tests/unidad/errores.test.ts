import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { ErrorDeDominio } from '../../src/compartido/dominio/errores';
import { manejadorDeErrores } from '../../src/compartido/presentacion/manejador-de-errores';
import { registroDeSolicitudes } from '../../src/compartido/presentacion/registro-de-solicitudes';
import { bitacoraSilenciosa, capturarBitacora, crearAppDePrueba } from '../ayuda/app-de-prueba';
import { esperarProblema } from '../ayuda/problema';

function appConRuta(manejador: RequestHandler) {
  const app = express();
  app.use(registroDeSolicitudes(bitacoraSilenciosa()));
  app.get('/prueba', manejador);
  app.use(manejadorDeErrores());
  return app;
}

describe('Errores uniformes', () => {
  test('Ruta inexistente', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/no-existe');

    esperarProblema(respuesta, 404, 'recurso-no-encontrado');
  });

  test('JSON mal formado', async () => {
    const respuesta = await request(crearAppDePrueba())
      .post('/salud/en-vivo')
      .set('content-type', 'application/json')
      .send('{"incompleto":');

    esperarProblema(respuesta, 400, 'json-invalido');
  });

  test('Regla de negocio incumplida', async () => {
    const app = appConRuta(() => {
      throw new ErrorDeDominio(
        'regla-incumplida',
        'stock-insuficiente',
        'No hay stock suficiente.',
      );
    });

    const respuesta = await request(app).get('/prueba');

    esperarProblema(respuesta, 422, 'stock-insuficiente');
    expect(respuesta.body.detail).toBe('No hay stock suficiente.');
  });

  test('Error inesperado', async () => {
    const app = appConRuta(() => {
      throw new Error('detalle interno secreto');
    });

    const respuesta = await request(app).get('/prueba');

    esperarProblema(respuesta, 500, 'error-interno');
    expect(JSON.stringify(respuesta.body)).not.toContain('detalle interno secreto');
  });

  test('traduce cada tipo de error de dominio a su estado HTTP', async () => {
    const casos = [
      ['no-encontrado', 404],
      ['conflicto', 409],
      ['no-autenticado', 401],
      ['prohibido', 403],
    ] as const;

    for (const [tipo, estado] of casos) {
      const app = appConRuta(() => {
        throw new ErrorDeDominio(tipo, `caso-${tipo}`, 'Caso de prueba.');
      });
      esperarProblema(await request(app).get('/prueba'), estado, `caso-${tipo}`);
    }
  });

  test('rechaza un cuerpo que supera el tamaño permitido', async () => {
    const respuesta = await request(crearAppDePrueba())
      .post('/salud/en-vivo')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ relleno: 'x'.repeat(200_000) }));

    esperarProblema(respuesta, 413, 'carga-demasiado-grande');
  });

  test('rechaza un juego de caracteres distinto de UTF-8 sin registrar un error interno', async () => {
    const { bitacora, lineas } = capturarBitacora();

    const respuesta = await request(crearAppDePrueba({ bitacora }))
      .post('/salud/en-vivo')
      .set('content-type', 'application/json; charset=latin1')
      .send('{}');
    await new Promise((resolver) => setImmediate(resolver));

    esperarProblema(respuesta, 415, 'tipo-de-contenido-no-admitido');
    expect(lineas.join('')).not.toContain('Error no controlado');
  });
});
