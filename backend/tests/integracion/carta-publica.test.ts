import type { Pool } from 'pg';
import request from 'supertest';
import {
  type ClientePrisma,
  crearClientePrisma,
} from '../../src/compartido/infraestructura/prisma';
import { resolverTema } from '../../src/modulos/catalogo';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import { guardarTema, sembrarCatalogo } from '../ayuda/catalogo-de-prueba';
import {
  crearNegocio,
  crearPoolAplicacion,
  crearPoolPropietario,
  eliminarNegocios,
  subdominioDePrueba,
} from '../ayuda/negocios-de-prueba';
import { esperarProblema } from '../ayuda/problema';

let propietario: Pool;
let aplicacion: Pool;
let prisma: ClientePrisma;
let app: ReturnType<typeof crearAppDePrueba>;
const subdominios = {
  dulce: subdominioDePrueba('dulce-portal'),
  vecino: subdominioDePrueba('cafe-vecino'),
  conTema: subdominioDePrueba('cafe-de-noche'),
  suspendido: subdominioDePrueba('cerrado-temporal'),
};
const negocios: string[] = [];

beforeAll(async () => {
  propietario = crearPoolPropietario();
  aplicacion = crearPoolAplicacion();
  prisma = crearClientePrisma(aplicacion);
  app = crearAppDePrueba({ prisma });

  const dulce = await crearNegocio(propietario, {
    subdominio: subdominios.dulce,
    nombre: 'Dulce Portal',
  });
  const vecino = await crearNegocio(propietario, { subdominio: subdominios.vecino });
  const suspendido = await crearNegocio(propietario, {
    subdominio: subdominios.suspendido,
    estado: 'suspendido',
  });
  const conTema = await crearNegocio(propietario, { subdominio: subdominios.conTema });
  negocios.push(dulce, vecino, suspendido, conTema);
  await guardarTema(propietario, conTema, {
    paleta: 'carbon',
    tipografia: 'moderna',
    formaDeFoto: 'redondeada',
    colorMarca: '#7A1F5C',
  });
  await sembrarCatalogo(propietario, conTema, [
    { nombre: 'Cafés', productos: [{ nombre: 'Café' }] },
  ]);

  await sembrarCatalogo(propietario, dulce, [
    {
      nombre: 'Dulces',
      productos: [
        { nombre: 'Crepe de fresa', tamanos: [{ nombre: 'Simple', precioCentimos: 1600 }] },
        { nombre: 'Producto oculto', visible: false },
        {
          nombre: 'Copa de helado',
          tamanos: [
            { nombre: '1 sabor', precioCentimos: 900, saboresMaximos: 1 },
            { nombre: '2 sabores', precioCentimos: 1300, saboresMaximos: 2 },
            { nombre: '3 sabores', precioCentimos: 1600, saboresMaximos: 3 },
          ],
          sabores: ['Fresa', 'Lúcuma'],
          toppings: [
            { nombre: 'Crema', precioCentimos: 0, incluido: true },
            { nombre: 'Chocolate', precioCentimos: 200 },
          ],
        },
      ],
    },
    {
      nombre: 'Bebidas',
      productos: [
        { nombre: 'Capuchino', tamanos: [{ nombre: '12 oz', precioCentimos: 900 }] },
        { nombre: 'Batido de fresa', tamanos: [{ nombre: '16 oz', precioCentimos: 1100 }] },
      ],
    },
    { nombre: 'Sección oculta', visible: false, productos: [{ nombre: 'Escondido' }] },
    { nombre: 'Solo ocultos', productos: [{ nombre: 'También oculto', visible: false }] },
  ]);
  await sembrarCatalogo(propietario, vecino, [
    { nombre: 'Del vecino', productos: [{ nombre: 'Producto del vecino' }] },
  ]);
});

afterAll(async () => {
  await eliminarNegocios(propietario, negocios);
  await prisma.$disconnect();
  await Promise.all([propietario.end(), aplicacion.end()]);
});

const consultarCarta = (subdominio: string) =>
  request(app).get(`/api/v1/negocios/${subdominio}/carta`);

describe('Negocio identificado por su subdominio', () => {
  test('Subdominio registrado', async () => {
    const respuesta = await consultarCarta(subdominios.dulce);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.negocio).toEqual({
      nombre: 'Dulce Portal',
      subdominio: subdominios.dulce,
    });
  });

  test('Subdominio inexistente', async () => {
    esperarProblema(
      await consultarCarta(subdominioDePrueba('no-registrado')),
      404,
      'negocio-no-encontrado',
    );
  });

  test('Negocio suspendido', async () => {
    const respuesta = await consultarCarta(subdominios.suspendido);

    esperarProblema(respuesta, 404, 'negocio-no-encontrado');
    expect(respuesta.body.detail).toBe(
      (await consultarCarta(subdominioDePrueba('no-registrado'))).body.detail,
    );
  });
});

describe('Tema guardado por negocio', () => {
  test('Carta de un restaurante', async () => {
    const subdominio = subdominioDePrueba('restaurante');
    const id = await crearNegocio(propietario, { subdominio, tipo: 'restaurante' });
    negocios.push(id);
    const respuesta = await consultarCarta(subdominio);
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.tema).toMatchObject({
      formaDeFoto: 'redondeada',
      estiloDeFondo: 'liso',
      tipografia: { id: 'editorial' },
    });
  });

  test('lee de PostgreSQL el tema guardado y su color propio', async () => {
    const respuesta = await consultarCarta(subdominios.conTema);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.tema).toEqual(
      resolverTema({
        paleta: 'carbon',
        tipografia: 'moderna',
        formaDeFoto: 'redondeada',
        colores: { marca: '#7A1F5C' },
      }).tema,
    );
  });
});

describe('Carta del negocio', () => {
  test('Secciones y productos en orden', async () => {
    const { body } = await consultarCarta(subdominios.dulce);

    expect(
      body.secciones.map((seccion: { nombre: string; productos: { nombre: string }[] }) => [
        seccion.nombre,
        seccion.productos.map((producto) => producto.nombre),
      ]),
    ).toEqual([
      ['Dulces', ['Crepe de fresa', 'Copa de helado']],
      ['Bebidas', ['Capuchino', 'Batido de fresa']],
    ]);
    expect(body.secciones[1].productos[0].tamanos[0].precioCentimos).toBe(900);
  });
});

describe('Variantes del producto', () => {
  test('Sabores y toppings del producto', async () => {
    const { body } = await consultarCarta(subdominios.dulce);
    const copa = body.secciones[0].productos[1];

    expect(
      copa.tamanos.map(({ nombre, saboresMaximos }: { nombre: string; saboresMaximos: number }) => [
        nombre,
        saboresMaximos,
      ]),
    ).toEqual([
      ['1 sabor', 1],
      ['2 sabores', 2],
      ['3 sabores', 3],
    ]);
    expect(copa.sabores.map(({ nombre }: { nombre: string }) => nombre)).toEqual([
      'Fresa',
      'Lúcuma',
    ]);
    expect(copa.toppings).toEqual([
      expect.objectContaining({ nombre: 'Crema', precioCentimos: 0, incluido: true }),
      expect.objectContaining({ nombre: 'Chocolate', precioCentimos: 200, incluido: false }),
    ]);
  });
});

describe('Disponibilidad visible', () => {
  test('Contenido oculto fuera de la carta', async () => {
    const respuesta = await consultarCarta(subdominios.dulce);

    expect(respuesta.status).toBe(200);
    const texto = JSON.stringify(respuesta.body.secciones);
    for (const oculto of ['Producto oculto', 'Sección oculta', 'Escondido', 'Solo ocultos']) {
      expect(texto).not.toContain(oculto);
    }
  });
});

describe('Caché de la carta', () => {
  test('Carta revalidada con ETag', async () => {
    const primera = await consultarCarta(subdominios.dulce);

    expect(primera.headers['cache-control']).toBe('no-cache');
    expect(primera.headers.etag).toEqual(expect.any(String));

    const revalidada = await consultarCarta(subdominios.dulce).set(
      'if-none-match',
      primera.headers.etag ?? '',
    );

    expect(revalidada.status).toBe(304);
    expect(revalidada.text).toBe('');
  });
});

describe('Contexto de negocio por solicitud', () => {
  test('Carta sin datos de otro negocio', async () => {
    const [dulce, vecino] = await Promise.all([
      consultarCarta(subdominios.dulce),
      consultarCarta(subdominios.vecino),
    ]);

    expect(dulce.status).toBe(200);
    expect(vecino.status).toBe(200);
    expect(JSON.stringify(vecino.body.secciones)).toContain('Producto del vecino');
    const texto = JSON.stringify(dulce.body.secciones);
    expect(texto).not.toContain('Del vecino');
    expect(texto).not.toContain('Producto del vecino');
  });
});
