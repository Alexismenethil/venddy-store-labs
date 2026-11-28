import request from 'supertest';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import { esperarProblema } from '../ayuda/problema';

const app = crearAppDePrueba();

describe('Paletas predefinidas en la API', () => {
  test('Catálogo de paletas', async () => {
    const respuesta = await request(app).get('/api/v1/temas/paletas');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.paletas.map(({ id }: { id: string }) => id)).toEqual([
      'venddy',
      'terracota',
      'bosque',
      'ciruela',
      'oceano',
      'carbon',
    ]);
    for (const { tema } of respuesta.body.paletas) {
      expect(tema.colores.tinta).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
});

describe('Colores propios en la API', () => {
  test('Color con formato inválido', async () => {
    const respuesta = await request(app)
      .post('/api/v1/temas/vista-previa')
      .send({ colores: { marca: 'rojo' } });

    esperarProblema(respuesta, 400, 'solicitud-invalida');
    expect(JSON.stringify(respuesta.body.errores)).toContain('marca');
  });
});

describe('Opciones de estilo en la API', () => {
  test('Opción desconocida', async () => {
    const respuesta = await request(app)
      .post('/api/v1/temas/vista-previa')
      .send({ tipografia: 'gotica' });

    esperarProblema(respuesta, 400, 'solicitud-invalida');
  });
});

describe('Vista previa sin guardar', () => {
  test('Vista previa de un tema propio', async () => {
    const respuesta = await request(app)
      .post('/api/v1/temas/vista-previa')
      .send({ paleta: 'terracota', colores: { acento: '#2563EB' } });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.tema).toMatchObject({ paleta: 'terracota', estiloDeFondo: 'papel' });
    expect(respuesta.body.tema.colores.acento).toBe('#2563EB');
    expect(respuesta.body.ajustes).toEqual(expect.any(Array));
  });
});
