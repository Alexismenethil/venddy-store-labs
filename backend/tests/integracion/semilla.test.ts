import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { MESAS_DE_DEMOSTRACION } from '../../prisma/mesas-de-demostracion';
import { idFijo, SUBDOMINIOS_DE_DEMOSTRACION, sembrar } from '../../prisma/semilla';
import {
  type ClientePrisma,
  crearClientePrisma,
} from '../../src/compartido/infraestructura/prisma';
import { URL_PRUEBAS_PROPIETARIO } from '../ayuda/entorno-de-pruebas';
import { crearNegocio, eliminarNegocios } from '../ayuda/negocios-de-prueba';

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
