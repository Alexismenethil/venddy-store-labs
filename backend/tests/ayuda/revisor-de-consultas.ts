import type { Pool } from 'pg';

export interface ConsultaSinIndice {
  tabla: string;
  motivo: 'recorre la tabla' | 'recorre los datos del negocio';
  consulta: string;
}

interface Nodo {
  'Node Type': string;
  'Relation Name'?: string;
  'Index Name'?: string;
  'Index Cond'?: string;
  'Recheck Cond'?: string;
  Filter?: string;
  Plans?: Nodo[];
}

export const TABLAS_QUE_CRECEN = new Set([
  'pedidos',
  'lineas_de_pedido',
  'comandas',
  'claves_de_idempotencia',
  'reservas',
  'movimientos_de_existencia',
  'retiros_de_pedido',
  'turnos_de_caja',
  'movimientos_de_caja',
  'cobros',
  'pagos_de_cobro',
  'claves_de_cobro',
  'sesiones_de_personal',
]);
const REVISABLE = /^\s*(?:SELECT|INSERT|UPDATE|DELETE|WITH)\b/i;
const NEGOCIO =
  /\(?negocio_id = (?:\(NULLIF\(current_setting\('app\.negocio_id'::text, true\), ''::text\)\)::uuid|\$\d+(?:::uuid)?)\)?/g;

const soloPorNegocio = (condicion: string) => !/[=<>]|ANY|IS /.test(condicion.replace(NEGOCIO, ''));

const indices = (nodo: Nodo): string[] => [
  ...(nodo['Index Name'] ? [nodo['Index Name']] : []),
  ...(nodo.Plans ?? [])
    .filter((hijo) => hijo['Node Type'] === 'Bitmap Index Scan')
    .flatMap(indices),
];

function hallazgos(
  nodo: Nodo,
  parciales: ReadonlySet<string>,
): Omit<ConsultaSinIndice, 'consulta'>[] {
  const tabla = nodo['Relation Name'];
  const condicion = nodo['Index Cond'] ?? nodo['Recheck Cond'];
  const propios: Omit<ConsultaSinIndice, 'consulta'>[] = [];
  if (tabla && nodo['Node Type'] === 'Seq Scan')
    propios.push({ tabla, motivo: 'recorre la tabla' });
  else if (
    tabla &&
    TABLAS_QUE_CRECEN.has(tabla) &&
    condicion &&
    nodo.Filter &&
    soloPorNegocio(condicion) &&
    !indices(nodo).some((indice) => parciales.has(indice))
  )
    propios.push({ tabla, motivo: 'recorre los datos del negocio' });
  return [...propios, ...(nodo.Plans ?? []).flatMap((hijo) => hallazgos(hijo, parciales))];
}

export interface ConsultaRegistrada {
  consulta: string;
  parametros: unknown[];
}

export async function revisarConsultas(
  pool: Pool,
  negocioId: string,
  consultas: Iterable<ConsultaRegistrada>,
  excepciones: Readonly<Record<string, string>> = {},
) {
  const sinIndice: ConsultaSinIndice[] = [];
  const sinPlan: { consulta: string; error: string }[] = [];
  let revisadas = 0;
  const cliente = await pool.connect();
  try {
    const { rows: parciales } = await cliente.query<{ nombre: string }>(
      'SELECT indexrelid::regclass::text AS nombre FROM pg_index WHERE indpred IS NOT NULL',
    );
    const indicesParciales = new Set(parciales.map(({ nombre }) => nombre));
    const unicas = new Map([...consultas].map((registrada) => [registrada.consulta, registrada]));
    for (const { consulta, parametros } of unicas.values()) {
      if (!REVISABLE.test(consulta) || consulta.includes('set_config(')) continue;
      await cliente.query('BEGIN');
      try {
        await cliente.query('SET LOCAL enable_seqscan = off');
        await cliente.query("SELECT set_config('app.negocio_id', $1, true)", [negocioId]);
        const { rows } = await cliente.query<{ 'QUERY PLAN': [{ Plan: Nodo }] }>(
          `EXPLAIN (FORMAT JSON) ${consulta}`,
          parametros,
        );
        revisadas++;
        const plan = rows[0]?.['QUERY PLAN'][0].Plan;
        for (const hallazgo of plan ? hallazgos(plan, indicesParciales) : [])
          if (!(hallazgo.tabla in excepciones)) sinIndice.push({ ...hallazgo, consulta });
      } catch (error) {
        sinPlan.push({ consulta, error: error instanceof Error ? error.message : String(error) });
      } finally {
        await cliente.query('ROLLBACK');
      }
    }
  } finally {
    cliente.release();
  }
  return { revisadas, sinIndice, sinPlan };
}
