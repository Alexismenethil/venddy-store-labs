import type { Pool } from 'pg';
import {
  crearNegocio,
  crearPoolAplicacion,
  crearPoolPropietario,
  crearSeccionConProducto,
  eliminarNegocios,
  enContexto,
  subdominioDePrueba,
} from '../ayuda/negocios-de-prueba';

let propietario: Pool;
let aplicacion: Pool;
const negocios = { a: '', b: '' };
const catalogo = { a: { seccionId: '', productoId: '' }, b: { seccionId: '', productoId: '' } };

beforeAll(async () => {
  propietario = crearPoolPropietario();
  aplicacion = crearPoolAplicacion();
  negocios.a = await crearNegocio(propietario, { subdominio: subdominioDePrueba('aislado-a') });
  negocios.b = await crearNegocio(propietario, { subdominio: subdominioDePrueba('aislado-b') });
  catalogo.a = await crearSeccionConProducto(propietario, negocios.a);
  catalogo.b = await crearSeccionConProducto(propietario, negocios.b);
});

afterAll(async () => {
  await eliminarNegocios(propietario, Object.values(negocios));
  await Promise.all([propietario.end(), aplicacion.end()]);
});

describe('RLS forzado en los datos de negocio', () => {
  test('Tablas de negocio con RLS forzado', async () => {
    const { rows } = await propietario.query<{
      tabla: string;
      habilitada: boolean;
      forzada: boolean;
      politicas: number;
    }>(`
      select c.relname as tabla, c.relrowsecurity as habilitada, c.relforcerowsecurity as forzada,
        (select count(*) from pg_policy p where p.polrelid = c.oid)::int as politicas
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and exists (
          select 1 from pg_attribute a
          where a.attrelid = c.oid and a.attname = 'negocio_id' and not a.attisdropped
        )
      order by c.relname`);

    expect(rows.map(({ tabla }) => tabla)).toEqual(
      expect.arrayContaining([
        'productos',
        'secciones',
        'tamanos',
        'temas_de_carta',
        'mesas',
        'pedidos',
        'contadores_de_pedidos',
        'lineas_de_pedido',
        'claves_de_idempotencia',
        'existencias',
        'reservas',
        'movimientos_de_existencia',
        'personal',
        'sesiones_de_personal',
        'estaciones',
        'secciones_en_estacion',
        'personal_en_estacion',
        'comandas',
        'turnos_de_caja',
        'movimientos_de_caja',
        'cobros',
        'pagos_de_cobro',
        'claves_de_cobro',
        'contadores_de_notas',
        'retiros_de_pedido',
      ]),
    );
    expect(
      rows.filter((fila) => !fila.habilitada || !fila.forzada || fila.politicas === 0),
    ).toEqual([]);
  });

  test('Registro de negocios sin borrado', async () => {
    const subdominio = subdominioDePrueba('registro');
    const id = await crearNegocio(aplicacion, { subdominio, nombre: 'Registro' });
    try {
      await aplicacion.query(
        "update negocios set estado = 'suspendido', pagado_hasta = date '2027-01-11' where id = $1",
        [id],
      );
      await expect(aplicacion.query('delete from negocios where id = $1', [id])).rejects.toThrow(
        /permission denied/,
      );
      for (const cambio of ["subdominio = 'otro'", "nombre = 'Otro'", "tipo = 'restaurante'"]) {
        await expect(
          aplicacion.query(`update negocios set ${cambio} where id = $1`, [id]),
        ).rejects.toThrow(/permission denied/);
      }
      const { rows } = await aplicacion.query(
        'select subdominio, nombre, tipo, estado, pagado_hasta::text from negocios where id = $1',
        [id],
      );
      expect(rows).toEqual([
        {
          subdominio,
          nombre: 'Registro',
          tipo: 'cafeteria',
          estado: 'suspendido',
          pagado_hasta: '2027-01-11',
        },
      ]);
    } finally {
      await eliminarNegocios(propietario, [id]);
    }
  });
});

describe('Contexto de negocio por solicitud', () => {
  test('Consulta sin contexto de negocio', async () => {
    const cliente = await aplicacion.connect();
    try {
      await cliente.query('begin');
      await cliente.query("select set_config('app.negocio_id', $1, true)", [negocios.a]);
      await cliente.query('commit');

      const { rows } = await cliente.query('select id from productos where id = any($1::uuid[])', [
        [catalogo.a.productoId, catalogo.b.productoId],
      ]);

      expect(rows).toEqual([]);
    } finally {
      cliente.release();
    }
  });

  test('Acceso cruzado rechazado', async () => {
    const [lectura, cambio] = await enContexto(aplicacion, negocios.a, async (cliente) => {
      const lectura = await cliente.query('select id from productos where id = $1', [
        catalogo.b.productoId,
      ]);
      const cambio = await cliente.query("update productos set nombre = 'Cambiado' where id = $1", [
        catalogo.b.productoId,
      ]);
      return [lectura, cambio];
    });

    expect(lectura.rowCount).toBe(0);
    expect(cambio.rowCount).toBe(0);
    await expect(
      enContexto(aplicacion, negocios.a, (cliente) =>
        cliente.query(
          "insert into productos (negocio_id, seccion_id, nombre) values ($1, $2, 'Ajeno')",
          [negocios.b, catalogo.b.seccionId],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});
