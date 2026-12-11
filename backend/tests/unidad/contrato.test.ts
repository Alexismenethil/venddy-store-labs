import request from 'supertest';
import type { InformeDeSalud } from '../../src/compartido/aplicacion/consultar-salud.caso-uso';
import { crearAppDePrueba, saludFija } from '../ayuda/app-de-prueba';
import { esperarProblema } from '../ayuda/problema';

describe('Contrato publicado', () => {
  test('Documentación interactiva', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/api-docs/');

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toMatch(/^text\/html/);
    expect(respuesta.text).toContain('Venddy Store API');
  });

  test('Contrato legible por máquinas', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/api-docs/openapi.json');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.openapi).toBe('3.1.1');
    expect(Object.keys(respuesta.body.paths)).toEqual([
      '/salud/en-vivo',
      '/salud/listo',
      '/api/v1/temas/paletas',
      '/api/v1/temas/vista-previa',
      '/api/v1/negocios/{subdominio}/carta',
      '/api/v1/negocios/{subdominio}/mesa',
      '/api/v1/negocios/{subdominio}/pedidos',
      '/api/v1/negocios/{subdominio}/pedidos/{id}',
      '/api/v1/negocios/{subdominio}/acceso',
      '/api/v1/negocios/{subdominio}/sesiones',
      '/api/v1/negocios/{subdominio}/sesion',
      '/api/v1/negocios/{subdominio}/personal',
      '/api/v1/negocios/{subdominio}/personal/{id}',
      '/api/v1/negocios/{subdominio}/personal/{id}/pin',
      '/api/v1/negocios/{subdominio}/personal/{id}/sesiones',
      '/api/v1/negocios/{subdominio}/mesas',
      '/api/v1/negocios/{subdominio}/mesas/{id}',
      '/api/v1/negocios/{subdominio}/mesas/{id}/token',
      '/api/v1/negocios/{subdominio}/estaciones',
      '/api/v1/negocios/{subdominio}/estaciones/{id}',
      '/api/v1/negocios/{subdominio}/cocina',
      '/api/v1/negocios/{subdominio}/cocina/vistas',
      '/api/v1/negocios/{subdominio}/cocina/comandas/{id}/estado',
      '/api/v1/negocios/{subdominio}/cocina/pedidos/{id}/entrega',
      '/api/v1/negocios/{subdominio}/caja/turno',
      '/api/v1/negocios/{subdominio}/caja/turno/movimientos',
      '/api/v1/negocios/{subdominio}/caja/turno/cierre',
      '/api/v1/negocios/{subdominio}/caja/cuentas',
      '/api/v1/negocios/{subdominio}/caja/cobros',
      '/api/v1/negocios/{subdominio}/caja/cobros/{id}',
      '/api/v1/negocios/{subdominio}/pedidos/{id}/anulacion',
      '/api/v1/negocios/{subdominio}/pedidos/{id}/lineas/{indice}/cantidad',
      '/api/v1/negocios/{subdominio}/catalogo',
      '/api/v1/negocios/{subdominio}/catalogo/secciones',
      '/api/v1/negocios/{subdominio}/catalogo/secciones/{id}',
      '/api/v1/negocios/{subdominio}/catalogo/secciones/orden',
      '/api/v1/negocios/{subdominio}/catalogo/secciones/{id}/productos/orden',
      '/api/v1/negocios/{subdominio}/catalogo/productos',
      '/api/v1/negocios/{subdominio}/catalogo/productos/{id}',
      '/api/v1/negocios/{subdominio}/catalogo/sabores',
      '/api/v1/negocios/{subdominio}/catalogo/sabores/{id}',
      '/api/v1/negocios/{subdominio}/catalogo/toppings',
      '/api/v1/negocios/{subdominio}/catalogo/toppings/{id}',
      '/api/v1/negocios/{subdominio}/catalogo/productos/{id}/foto',
      '/api/v1/negocios/{subdominio}/catalogo/sabores/{id}/foto',
      '/api/v1/negocios/{subdominio}/catalogo/tema/foto-de-fondo',
      '/api/v1/negocios/{subdominio}/catalogo/tema',
      '/api/v1/negocios/{subdominio}/catalogo/tema/portada',
      '/api/v1/negocios/{subdominio}/inventario',
      '/api/v1/negocios/{subdominio}/inventario/{id}',
      '/api/v1/negocios/{subdominio}/inventario/{id}/ajustes',
      '/api/v1/negocios/{subdominio}/inventario/{id}/movimientos',
      '/api/v1/negocios/{subdominio}/reportes/ventas',
      '/api/v1/negocios/{subdominio}/reportes/ventas.csv',
      '/api/v1/negocios/{subdominio}/reportes/lectura',
      '/api/v1/negocios/{subdominio}/reportes/preguntas',
      '/api/v1/negocios/{subdominio}/clientes/acceso',
      '/api/v1/negocios/{subdominio}/clientes/sesion',
      '/api/v1/negocios/{subdominio}/clientes/sesion/pedidos',
      '/api/v1/negocios/{subdominio}/clientes',
      '/api/v1/plataforma/acceso',
      '/api/v1/plataforma/sesion',
      '/api/v1/plataforma/negocios',
      '/api/v1/plataforma/negocios/{id}',
      '/api/v1/plataforma/asistente',
      '/api/v1/plataforma/propuestas',
      '/api/v1/altas/asistente',
      '/api/v1/altas/propuestas',
      '/api/v1/altas',
    ]);
  });
});

describe('Solicitudes validadas contra el contrato', () => {
  test('Parámetro no documentado', async () => {
    const respuesta = await request(crearAppDePrueba()).get('/salud/en-vivo?desconocido=1');

    esperarProblema(respuesta, 400, 'solicitud-invalida');
    expect(JSON.stringify(respuesta.body.errores)).toContain('desconocido');
  });

  test('Método no documentado', async () => {
    const respuesta = await request(crearAppDePrueba()).delete('/salud/en-vivo');

    esperarProblema(respuesta, 405, 'metodo-no-permitido');
  });
});

describe('Respuestas fieles al contrato', () => {
  test('Respuesta fuera del contrato', async () => {
    const informeInvalido = {
      listo: true,
      dependencias: { baseDeDatos: 'en-mantenimiento' },
    } as unknown as InformeDeSalud;
    const app = crearAppDePrueba({ consultarSalud: saludFija(informeInvalido) });

    const respuesta = await request(app).get('/salud/listo');

    esperarProblema(respuesta, 500, 'error-interno');
  });
});
