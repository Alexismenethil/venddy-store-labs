import { Pool } from 'pg';
import type { Logger } from 'pino';
import type { DependenciaVerificable } from '../aplicacion/consultar-salud.caso-uso';
import type { Entorno } from './configuracion';

export function crearPool(url: string, conexionesMaximas: number, bitacora: Logger): Pool {
  const pool = new Pool({
    connectionString: url,
    max: conexionesMaximas,
    connectionTimeoutMillis: 3_000,
    idleTimeoutMillis: 30_000,
    application_name: 'venddy-api',
  });
  pool.on('error', (error) => {
    bitacora.error({ err: error }, 'Una conexión inactiva de PostgreSQL falló');
  });
  return pool;
}

export class BaseDeDatosPostgres implements DependenciaVerificable {
  readonly nombre = 'baseDeDatos';

  constructor(
    private readonly pool: Pool,
    private readonly plazoMs = 2_000,
  ) {}

  async comprobar(): Promise<void> {
    let temporizador: NodeJS.Timeout | undefined;
    const vencimiento = new Promise<never>((_, rechazar) => {
      temporizador = setTimeout(
        () => rechazar(new Error('PostgreSQL no respondió a tiempo')),
        this.plazoMs,
      );
    });
    try {
      await Promise.race([this.pool.query('select 1'), vencimiento]);
    } finally {
      clearTimeout(temporizador);
    }
  }
}

export class CredencialPrivilegiada extends Error {
  override readonly name = 'CredencialPrivilegiada';
}

export async function comprobarCredencial(
  pool: Pool,
  entorno: Entorno,
  bitacora: Logger,
): Promise<void> {
  const { rows } = await pool.query<{ rol: string; privilegiado: boolean }>(
    'select rolname as rol, (rolsuper or rolbypassrls) as privilegiado from pg_roles where rolname = current_user',
  );
  const fila = rows[0];
  if (!fila?.privilegiado) return;

  const mensaje = `El rol de PostgreSQL "${fila.rol}" es superusuario o tiene BYPASSRLS; la API debe conectarse con el rol de aplicación.`;
  if (entorno === 'production') throw new CredencialPrivilegiada(mensaje);
  bitacora.warn({ rol: fila.rol }, mensaje);
}
