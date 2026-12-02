import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { PedidosDeClientes } from '../aplicacion/contratos-de-fidelidad';
import type { FirmaDeSeguimiento } from '../aplicacion/puertos';

export class PedidosDeClientesPrisma implements PedidosDeClientes {
  constructor(private readonly firma: FirmaDeSeguimiento) {}

  async historial(tx: Transaccion, negocioId: string, clienteId: string, limite: number) {
    const filas = await clienteDe(tx).pedido.findMany({
      where: { clienteId },
      orderBy: { recibidoEn: 'desc' },
      take: limite,
      select: {
        id: true,
        numero: true,
        estado: true,
        consumo: true,
        mesaNombre: true,
        recibidoEn: true,
        totalCentimos: true,
        lineas: {
          where: { cantidad: { gt: 0 } },
          orderBy: { indice: 'asc' },
          select: { producto: true, tamano: true, cantidad: true, cantidadRetirada: true },
        },
      },
    });
    return filas.map(({ mesaNombre, recibidoEn, totalCentimos, lineas, ...pedido }) => ({
      ...pedido,
      mesa: mesaNombre,
      recibidoEn: recibidoEn.toISOString(),
      totalCentimos: Number(totalCentimos),
      lineas: lineas
        .filter(({ cantidad, cantidadRetirada }) => cantidad > cantidadRetirada)
        .map(({ cantidad, cantidadRetirada, ...linea }) => ({
          ...linea,
          cantidad: cantidad - cantidadRetirada,
        })),
      seguimiento: this.firma.firmar(negocioId, pedido.id),
    }));
  }

  async indicadores(tx: Transaccion, recientesDesde: Date, clienteIds: readonly string[]) {
    if (clienteIds.length === 0) return [];
    const filas = await clienteDe(tx).$queryRaw<
      {
        clienteId: string;
        pedidos: number;
        pedidosRecientes: number;
        gasto: bigint;
        ultimo: Date | null;
      }[]
    >`
      SELECT cliente_id AS "clienteId", count(*)::int AS pedidos,
        (count(*) FILTER (WHERE recibido_en >= ${recientesDesde}::timestamptz))::int AS "pedidosRecientes",
        sum(total_centimos)::int8 AS gasto, max(recibido_en) AS ultimo
      FROM pedidos
      WHERE cliente_id = ANY(${[...clienteIds]}::uuid[]) AND estado <> 'anulado'
      GROUP BY cliente_id`;
    return filas.map(({ gasto, ultimo, ...fila }) => ({
      ...fila,
      gastoCentimos: Number(gasto),
      ultimoPedidoEn: ultimo?.toISOString() ?? null,
    }));
  }

  async destacados(tx: Transaccion, recientesDesde: Date, limite: number) {
    const filas = await clienteDe(tx).$queryRaw<{ clienteId: string }[]>`
      SELECT cliente_id AS "clienteId"
      FROM pedidos
      WHERE cliente_id IS NOT NULL AND estado <> 'anulado'
        AND recibido_en >= ${recientesDesde}::timestamptz
      GROUP BY cliente_id
      ORDER BY count(*) DESC, sum(total_centimos) DESC, cliente_id
      LIMIT ${limite}`;
    return filas.map(({ clienteId }) => clienteId);
  }

  async frecuentes(tx: Transaccion, recientesDesde: Date, minimo: number) {
    const [fila] = await clienteDe(tx).$queryRaw<{ frecuentes: number }[]>`
      SELECT count(*)::int AS frecuentes FROM (
        SELECT cliente_id FROM pedidos
        WHERE cliente_id IS NOT NULL AND estado <> 'anulado'
          AND recibido_en >= ${recientesDesde}::timestamptz
        GROUP BY cliente_id
        HAVING count(*) >= ${minimo}
      ) AS frecuentes`;
    return fila?.frecuentes ?? 0;
  }
}
