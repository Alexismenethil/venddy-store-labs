import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { Prisma } from '../../../generated/prisma/client';
import type {
  ComprobanteDelPeriodo,
  PagoPorMedio,
  PeriodoLocal,
  TurnoDelPeriodo,
  VentaAgrupada,
  VentasDelPeriodo,
} from '../aplicacion/contratos-de-reportes';
import type { MedioDePago } from '../dominio/operacion';

const enRango = ({ desde, hasta, zonaHoraria }: PeriodoLocal, columna: Prisma.Sql) => Prisma.sql`
  ${columna} >= (${desde}::date)::timestamp AT TIME ZONE ${zonaHoraria}
  AND ${columna} < (${hasta}::date + 1)::timestamp AT TIME ZONE ${zonaHoraria}`;

const numero = (valor: bigint | number | null) => (valor === null ? null : Number(valor));

export class VentasDelPeriodoPrisma implements VentasDelPeriodo {
  async ventas(tx: Transaccion, periodo: PeriodoLocal): Promise<VentaAgrupada[]> {
    const filas = await clienteDe(tx).$queryRaw<
      { fecha: string; hora: number; ventas: bigint; comprobantes: number }[]
    >`
      SELECT to_char(c.local, 'YYYY-MM-DD') AS fecha, extract(hour FROM c.local)::int AS hora,
        sum(c.total_centimos)::int8 AS ventas, count(*)::int AS comprobantes
      FROM (SELECT total_centimos, creado_en AT TIME ZONE ${periodo.zonaHoraria} AS local
        FROM cobros WHERE ${enRango(periodo, Prisma.sql`creado_en`)}) AS c
      GROUP BY 1, 2`;
    return filas.map(({ fecha, hora, ventas, comprobantes }) => ({
      fecha,
      hora,
      ventasCentimos: Number(ventas),
      comprobantes,
    }));
  }

  async mediosDePago(tx: Transaccion, periodo: PeriodoLocal): Promise<PagoPorMedio[]> {
    const filas = await clienteDe(tx).$queryRaw<
      { medio: MedioDePago; monto: bigint; cobros: number }[]
    >`
      SELECT p.medio::text AS medio, sum(p.monto_centimos)::int8 AS monto, count(*)::int AS cobros
      FROM cobros c JOIN pagos_de_cobro p ON p.negocio_id = c.negocio_id AND p.cobro_id = c.id
      WHERE ${enRango(periodo, Prisma.sql`c.creado_en`)}
      GROUP BY p.medio`;
    return filas.map(({ medio, monto, cobros }) => ({
      medio,
      montoCentimos: Number(monto),
      cobros,
    }));
  }

  async turnos(tx: Transaccion, { desde, hasta, zonaHoraria }: PeriodoLocal) {
    const filas = await clienteDe(tx).$queryRaw<
      {
        id: string;
        abiertoEn: Date;
        cerradoEn: Date | null;
        fondo: bigint;
        esperado: bigint | null;
        contado: bigint | null;
        diferencia: bigint | null;
        cobros: number;
      }[]
    >`
      SELECT t.id, t.abierto_en AS "abiertoEn", t.cerrado_en AS "cerradoEn", t.fondo_centimos AS fondo,
        t.esperado_centimos AS esperado, t.contado_centimos AS contado,
        t.diferencia_centimos AS diferencia,
        (SELECT count(*) FROM cobros c WHERE c.negocio_id = t.negocio_id AND c.turno_id = t.id)::int AS cobros
      FROM turnos_de_caja t
      WHERE ${enRango({ desde, hasta, zonaHoraria }, Prisma.sql`t.abierto_en`)}
      ORDER BY t.abierto_en`;
    return filas.map(
      ({ fondo, esperado, contado, diferencia, ...turno }): TurnoDelPeriodo => ({
        ...turno,
        fondoCentimos: Number(fondo),
        esperadoCentimos: numero(esperado),
        contadoCentimos: numero(contado),
        diferenciaCentimos: numero(diferencia),
      }),
    );
  }

  async comprobantes(tx: Transaccion, periodo: PeriodoLocal): Promise<ComprobanteDelPeriodo[]> {
    const filas = await clienteDe(tx).$queryRaw<
      {
        creadoEn: Date;
        numero: number;
        mesa: string;
        cajero: string;
        total: bigint;
        vuelto: bigint;
        pagos: Record<MedioDePago, number>;
      }[]
    >`
      SELECT c.creado_en AS "creadoEn", c.numero, c.mesa, c.cajero, c.total_centimos AS total,
        c.vuelto_centimos AS vuelto,
        coalesce(jsonb_object_agg(p.medio, p.monto_centimos) FILTER (WHERE p.medio IS NOT NULL), '{}') AS pagos
      FROM cobros c LEFT JOIN pagos_de_cobro p ON p.negocio_id = c.negocio_id AND p.cobro_id = c.id
      WHERE ${enRango(periodo, Prisma.sql`c.creado_en`)}
      GROUP BY c.id
      ORDER BY c.creado_en, c.numero`;
    return filas.map(({ total, vuelto, ...comprobante }) => ({
      ...comprobante,
      totalCentimos: Number(total),
      vueltoCentimos: Number(vuelto),
    }));
  }
}
