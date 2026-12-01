import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  CierreDePedidos,
  CuentasPorCobrar,
  PedidoParaCobro,
} from '../aplicacion/contratos-de-caja';
import { CON_LINEAS, convertirPedido } from './repositorio-de-pedidos.prisma';

export class ContratosDeCajaPrisma implements CuentasPorCobrar, CierreDePedidos {
  async listar(tx: Transaccion) {
    const pedidos = await clienteDe(tx).pedido.findMany({
      where: { cobroId: null, anuladoEn: null, estado: { not: 'anulado' } },
      orderBy: [{ recibidoEn: 'asc' }, { id: 'asc' }],
      include: CON_LINEAS,
    });
    return pedidos.map((fila) => ({ mesaId: fila.mesaId, pedido: convertirPedido(fila) }));
  }

  async delCobro(tx: Transaccion, cobroId: string) {
    const pedidos = await clienteDe(tx).pedido.findMany({
      where: { cobroId },
      orderBy: { numero: 'asc' },
      include: CON_LINEAS,
    });
    return pedidos.map(convertirPedido);
  }

  async bloquearParaCobro(tx: Transaccion, ids: string[]) {
    const filas = await clienteDe(tx).$queryRaw<
      (Omit<PedidoParaCobro, 'totalCentimos'> & { totalCentimos: bigint })[]
    >`
      SELECT id, mesa_id AS "mesaId", mesa_nombre AS mesa, cobro_id AS "cobroId", estado, total_centimos AS "totalCentimos"
      FROM pedidos WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR UPDATE`;
    return filas.map(({ totalCentimos, ...fila }) => ({
      ...fila,
      totalCentimos: Number(totalCentimos),
    }));
  }

  async marcarCobrados(tx: Transaccion, ids: string[], cobroId: string) {
    const actualizados = await clienteDe(tx).$executeRaw`
      UPDATE pedidos SET cobro_id = ${cobroId}::uuid, cobrado_en = clock_timestamp()
      WHERE id = ANY(${ids}::uuid[]) AND cobro_id IS NULL AND estado <> 'anulado'`;
    if (actualizados !== ids.length)
      throw new Error('El cobro no cerró todos los pedidos bloqueados.');
  }
}
