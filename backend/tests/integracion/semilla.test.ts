import { createHash, randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import request from 'supertest';
import { MESAS_DE_DEMOSTRACION } from '../../prisma/mesas-de-demostracion';
import { idFijo, SUBDOMINIOS_DE_DEMOSTRACION, sembrar } from '../../prisma/semilla';
import {
  type ClientePrisma,
  crearClientePrisma,
} from '../../src/compartido/infraestructura/prisma';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import { URL_PRUEBAS_PROPIETARIO } from '../ayuda/entorno-de-pruebas';
import { crearNegocio, crearPoolAplicacion, eliminarNegocios } from '../ayuda/negocios-de-prueba';

let pool: Pool;
let prisma: ClientePrisma;

const identidades = async () => {
  const { rows } = await pool.query<{ id: string }>(
    `select id from negocios where subdominio = any($1)
     union all select p.id from productos p join negocios n on n.id = p.negocio_id
     where n.subdominio = any($1)
     order by 1`,
    [SUBDOMINIOS_DE_DEMOSTRACION],
  );
  return rows.map(({ id }) => id);
};

const borrarDemostracion = () =>
  eliminarNegocios(
    pool,
    SUBDOMINIOS_DE_DEMOSTRACION.map((subdominio) => idFijo(`negocio:${subdominio}`)),
  );

beforeAll(() => {
  pool = new Pool({ connectionString: URL_PRUEBAS_PROPIETARIO, max: 2 });
  prisma = crearClientePrisma(pool);
});

afterAll(async () => {
  await borrarDemostracion();
  await prisma.$disconnect();
  await pool.end();
});

describe('Semilla de demostración', () => {
  test('conserva sus identificadores al repetirse', async () => {
    await borrarDemostracion();

    await sembrar(prisma);
    const primera = await identidades();
    await sembrar(prisma);

    expect(primera.length).toBeGreaterThan(SUBDOMINIOS_DE_DEMOSTRACION.length);
    expect(await identidades()).toEqual(primera);
  });

  test('Token guardado como resumen', async () => {
    await sembrar(prisma);
    const { rows } = await pool.query<{ subdominio: string; token_resumen: string }>(
      'select n.subdominio, m.token_resumen from mesas m join negocios n on n.id = m.negocio_id where n.subdominio = any($1)',
      [SUBDOMINIOS_DE_DEMOSTRACION],
    );
    const esperados = Object.entries(MESAS_DE_DEMOSTRACION).flatMap(([subdominio, mesas]) =>
      mesas.map(({ token }) => ({
        subdominio,
        token_resumen: createHash('sha256').update(token).digest('hex'),
      })),
    );
    expect(rows).toEqual(expect.arrayContaining(esperados));
    expect(rows).toHaveLength(esperados.length);
  });

  test('Bebidas solo en la barra', async () => {
    await sembrar(prisma);
    const aplicacion = crearPoolAplicacion();
    const app = crearAppDePrueba({ prisma: crearClientePrisma(aplicacion) });
    const linea = (subdominio: string, producto: string) => ({
      productoId: idFijo(`${subdominio}:producto:${producto}`),
      tamanoId: idFijo(`${subdominio}:tamano:${producto}:0`),
      cantidad: 1,
      saborIds: [],
      toppingIds: [],
      nota: '',
    });
    try {
      for (const [subdominio, comida, bebida] of [
        ['dulce-portal', 'crepe-de-fresa', 'jugo-de-mango'],
        ['cafe-alameda', 'red-velvet', 'capuchino'],
      ] as const) {
        const respuesta = await request(app)
          .post(`/api/v1/negocios/${subdominio}/pedidos`)
          .set('Authorization', `Bearer ${MESAS_DE_DEMOSTRACION[subdominio]?.[0]?.token}`)
          .set('Idempotency-Key', randomUUID())
          .send({
            cliente: { nombre: 'Valeria' },
            consumo: 'mesa',
            lineas: [linea(subdominio, comida), linea(subdominio, bebida)],
          });
        expect(respuesta.status).toBe(201);
        const { rows } = await pool.query<{ producto: string; estacion: string }>(
          `select l.producto, e.nombre as estacion from lineas_de_pedido l
           join estaciones e on e.negocio_id = l.negocio_id and e.id = l.estacion_id
           where l.pedido_id = $1 order by l.indice`,
          [respuesta.body.id],
        );
        expect(rows.map(({ estacion }) => estacion)).toEqual(['Cocina', 'Barra']);
      }
    } finally {
      await aplicacion.end();
    }
  });

  test('rechaza un subdominio que ya pertenece a otro negocio', async () => {
    await borrarDemostracion();
    const [dulce, cafe] = SUBDOMINIOS_DE_DEMOSTRACION;
    const ajeno = await crearNegocio(pool, { subdominio: dulce ?? '', nombre: 'Negocio ajeno' });

    try {
      await expect(sembrar(prisma)).rejects.toThrow(dulce);
      const { rows } = await pool.query<{ nombre: string }>(
        'select nombre from negocios where subdominio = any($1)',
        [[dulce, cafe]],
      );
      expect(rows).toEqual([{ nombre: 'Negocio ajeno' }]);
    } finally {
      await eliminarNegocios(pool, [ajeno]);
    }
  });
});
