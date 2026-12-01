import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  Arqueo,
  OperadorDeCaja,
  RepositorioDeTurnos,
  SolicitudDeMovimiento,
} from '../aplicacion/puertos';
import { efectivoEsperado, type TotalesPorMedio } from '../dominio/operacion';

interface FilaDeTurno {
  id: string;
  abiertoEn: Date;
  aperturaPorId: string;
  fondoCentimos: bigint;
  cobros: bigint;
  ingresosCentimos: bigint;
  retirosCentimos: bigint;
  efectivo: bigint;
  yape: bigint;
  plin: bigint;
  tarjeta: bigint;
  transferencia: bigint;
}

export class RepositorioDeTurnosPrisma implements RepositorioDeTurnos {
  async abierto(tx: Transaccion, bloquear: boolean) {
    const db = clienteDe(tx);
    if (!bloquear) {
      const turno = await db.turnoDeCaja.findFirst({
        where: { cerradoEn: null },
        select: { id: true },
      });
      return turno?.id ?? null;
    }
    const [turno] = await db.$queryRaw<{ id: string }[]>`
      SELECT id FROM turnos_de_caja WHERE cerrado_en IS NULL FOR UPDATE`;
    return turno?.id ?? null;
  }

  async abrir(tx: Transaccion, { negocioId, persona }: OperadorDeCaja, fondoCentimos: number) {
    const [fila] = await clienteDe(tx).$queryRaw<{ id: string }[]>`
      INSERT INTO turnos_de_caja (negocio_id, apertura_por_id, fondo_centimos)
      VALUES (${negocioId}::uuid, ${persona.id}::uuid, ${BigInt(fondoCentimos)})
      ON CONFLICT (negocio_id) WHERE cerrado_en IS NULL DO NOTHING RETURNING id`;
    return fila?.id ?? null;
  }

  async resumen(tx: Transaccion, id: string) {
    const [fila] = await clienteDe(tx).$queryRaw<FilaDeTurno[]>`
      SELECT t.id, t.abierto_en AS "abiertoEn", t.apertura_por_id AS "aperturaPorId",
        t.fondo_centimos AS "fondoCentimos", c.cobros,
        COALESCE(m.ingresos, 0)::bigint AS "ingresosCentimos",
        COALESCE(m.retiros, 0)::bigint AS "retirosCentimos",
        COALESCE(p.efectivo, 0)::bigint AS efectivo, COALESCE(p.yape, 0)::bigint AS yape,
        COALESCE(p.plin, 0)::bigint AS plin, COALESCE(p.tarjeta, 0)::bigint AS tarjeta,
        COALESCE(p.transferencia, 0)::bigint AS transferencia
      FROM turnos_de_caja t
      CROSS JOIN LATERAL (
        SELECT count(*) AS cobros FROM cobros WHERE negocio_id = t.negocio_id AND turno_id = t.id
      ) c
      CROSS JOIN LATERAL (
        SELECT sum(monto_centimos) FILTER (WHERE tipo = 'ingreso') AS ingresos,
               sum(monto_centimos) FILTER (WHERE tipo = 'retiro') AS retiros
        FROM movimientos_de_caja WHERE negocio_id = t.negocio_id AND turno_id = t.id
      ) m
      CROSS JOIN LATERAL (
        SELECT sum(p.monto_centimos) FILTER (WHERE p.medio = 'efectivo') AS efectivo,
               sum(p.monto_centimos) FILTER (WHERE p.medio = 'yape') AS yape,
               sum(p.monto_centimos) FILTER (WHERE p.medio = 'plin') AS plin,
               sum(p.monto_centimos) FILTER (WHERE p.medio = 'tarjeta') AS tarjeta,
               sum(p.monto_centimos) FILTER (WHERE p.medio = 'transferencia') AS transferencia
        FROM pagos_de_cobro p JOIN cobros c ON (c.negocio_id, c.id) = (p.negocio_id, p.cobro_id)
        WHERE c.negocio_id = t.negocio_id AND c.turno_id = t.id
      ) p WHERE t.id = ${id}::uuid`;
    if (!fila) throw new Error('El turno dejó de existir.');
    const totalesPorMedio: TotalesPorMedio = {
      efectivo: Number(fila.efectivo),
      yape: Number(fila.yape),
      plin: Number(fila.plin),
      tarjeta: Number(fila.tarjeta),
      transferencia: Number(fila.transferencia),
    };
    const saldos = {
      fondoCentimos: Number(fila.fondoCentimos),
      ingresosCentimos: Number(fila.ingresosCentimos),
      retirosCentimos: Number(fila.retirosCentimos),
      totalesPorMedio,
    };
    return {
      id,
      aperturaPorId: fila.aperturaPorId,
      abiertoEn: fila.abiertoEn.toISOString(),
      cobros: Number(fila.cobros),
      ...saldos,
      efectivoEsperadoCentimos: efectivoEsperado(saldos),
      totalCobradoCentimos: Object.values(totalesPorMedio).reduce((suma, monto) => suma + monto, 0),
    };
  }

  async mover(
    tx: Transaccion,
    acceso: OperadorDeCaja,
    turnoId: string,
    movimiento: SolicitudDeMovimiento,
  ) {
    const fila = await clienteDe(tx).movimientoDeCaja.create({
      data: {
        ...movimiento,
        montoCentimos: BigInt(movimiento.montoCentimos),
        turnoId,
        negocioId: acceso.negocioId,
        personalId: acceso.persona.id,
      },
    });
    return {
      ...movimiento,
      id: fila.id,
      turnoId,
      personalId: fila.personalId,
      creadoEn: fila.creadoEn.toISOString(),
    };
  }

  async cerrar(tx: Transaccion, autor: string, arqueo: Omit<Arqueo, 'cerradoEn'>) {
    const {
      turnoId,
      esperadoCentimos,
      contadoCentimos,
      diferenciaCentimos,
      observacion,
      totalesPorMedio,
    } = arqueo;
    const [fila] = await clienteDe(tx).$queryRaw<{ cerradoEn: Date }[]>`
      UPDATE turnos_de_caja SET cierre_por_id = ${autor}::uuid, cerrado_en = clock_timestamp(),
         esperado_centimos = ${BigInt(esperadoCentimos)}, contado_centimos = ${BigInt(contadoCentimos)},
         diferencia_centimos = ${BigInt(diferenciaCentimos)}, observacion = ${observacion},
         totales_por_medio = ${JSON.stringify(totalesPorMedio)}::jsonb
      WHERE id = ${turnoId}::uuid AND cerrado_en IS NULL RETURNING cerrado_en AS "cerradoEn"`;
    if (!fila) throw new Error('No se registró el cierre del turno bloqueado.');
    return { ...arqueo, cerradoEn: fila.cerradoEn.toISOString() };
  }

  async turnoParaReimprimir(tx: Transaccion) {
    const [fila] = await clienteDe(tx).$queryRaw<{ id: string }[]>`
      SELECT id FROM turnos_de_caja ORDER BY cerrado_en DESC NULLS FIRST, id DESC LIMIT 1`;
    return fila?.id ?? null;
  }
}
