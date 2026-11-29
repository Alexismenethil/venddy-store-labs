import { randomUUID } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { URL_PRUEBAS_APP, URL_PRUEBAS_PROPIETARIO } from './entorno-de-pruebas';

export const crearPoolPropietario = () =>
  new Pool({ connectionString: URL_PRUEBAS_PROPIETARIO, max: 2 });
export const crearPoolAplicacion = () => new Pool({ connectionString: URL_PRUEBAS_APP, max: 4 });

export const subdominioDePrueba = (base: string) => `${base}-${randomUUID().slice(0, 8)}`;

export async function enContexto<T>(
  pool: Pool,
  negocioId: string,
  trabajo: (cliente: PoolClient) => Promise<T>,
): Promise<T> {
  const cliente = await pool.connect();
  try {
    await cliente.query('begin');
    await cliente.query("select set_config('app.negocio_id', $1, true)", [negocioId]);
    const resultado = await trabajo(cliente);
    await cliente.query('commit');
    return resultado;
  } catch (error) {
    await cliente.query('rollback');
    throw error;
  } finally {
    cliente.release();
  }
}

export async function crearNegocio(
  pool: Pool,
  datos: {
    subdominio: string;
    nombre?: string;
    estado?: 'activo' | 'suspendido';
    tipo?: 'cafeteria' | 'restaurante';
  },
): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    'insert into negocios (subdominio, nombre, estado, tipo) values ($1, $2, $3, $4) returning id',
    [
      datos.subdominio,
      datos.nombre ?? `Negocio ${datos.subdominio}`,
      datos.estado ?? 'activo',
      datos.tipo ?? 'cafeteria',
    ],
  );
  return rows[0]?.id ?? '';
}

export async function crearSeccionConProducto(
  pool: Pool,
  negocioId: string,
): Promise<{ seccionId: string; productoId: string }> {
  return enContexto(pool, negocioId, async (cliente) => {
    const seccion = await cliente.query<{ id: string }>(
      "insert into secciones (negocio_id, nombre) values ($1, 'Dulces') returning id",
      [negocioId],
    );
    const seccionId = seccion.rows[0]?.id ?? '';
    const producto = await cliente.query<{ id: string }>(
      "insert into productos (negocio_id, seccion_id, nombre) values ($1, $2, 'Crepe') returning id",
      [negocioId, seccionId],
    );
    return { seccionId, productoId: producto.rows[0]?.id ?? '' };
  });
}

export async function eliminarNegocios(pool: Pool, ids: string[]): Promise<void> {
  await pool.query('delete from negocios where id = any($1::uuid[])', [ids]);
}
