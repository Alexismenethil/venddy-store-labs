import request from 'supertest';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import { esperarProblema } from '../ayuda/problema';

describe('Formato del subdominio en la API', () => {
  test('Subdominio con formato inválido', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/api/v1/negocios/Dulce_Portal/carta');

    esperarProblema(respuesta, 400, 'solicitud-invalida');
    expect(JSON.stringify(respuesta.body.errores)).toContain('subdominio');
  });
});
