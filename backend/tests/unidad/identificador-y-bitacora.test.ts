import request from 'supertest';
import { capturarBitacora, crearAppDePrueba } from '../ayuda/app-de-prueba';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('Identificador de solicitud', () => {
  test('Identificador generado', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/salud/en-vivo');

    expect(respuesta.headers['x-request-id']).toMatch(UUID);
  });

  test('Identificador propagado', async () => {
    const respuesta = await request(crearAppDePrueba())
      .get('/salud/en-vivo')
      .set('x-request-id', 'caja-01.turno_2-abc');

    expect(respuesta.headers['x-request-id']).toBe('caja-01.turno_2-abc');
  });

  test('Identificador inseguro reemplazado', async () => {
    const app = crearAppDePrueba();

    for (const inseguro of ['<script>alert(1)</script>', 'a'.repeat(129)]) {
      const respuesta = await request(app).get('/salud/en-vivo').set('x-request-id', inseguro);

      expect(respuesta.headers['x-request-id']).not.toBe(inseguro);
      expect(respuesta.headers['x-request-id']).toMatch(UUID);
    }
  });
});

describe('Bitácora sin secretos', () => {
  test('Cabeceras sensibles censuradas', async () => {
    const { bitacora, lineas } = capturarBitacora();

    const respuesta = await request(crearAppDePrueba({ bitacora }))
      .get('/no-existe')
      .set('authorization', 'Bearer token-secreto-123')
      .set('cookie', 'sesion=cookie-secreta-456');
    await new Promise((resolver) => setImmediate(resolver));
    const registro = lineas.join('');

    expect(registro).toContain('[censurado]');
    expect(registro).not.toContain('token-secreto-123');
    expect(registro).not.toContain('cookie-secreta-456');
    expect(registro).toContain(respuesta.headers['x-request-id']);
  });
});
