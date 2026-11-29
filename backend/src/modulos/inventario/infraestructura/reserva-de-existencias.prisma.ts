import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  LineaPorReservar,
  MovimientoDeReserva,
  ReservaDeExistencias,
} from '../aplicacion/reserva-de-existencias';

export class ReservaDeExistenciasPrisma implements ReservaDeExistencias {
  async descontar(transaccion: Transaccion, lineas: LineaPorReservar[]) {
    const prisma = clienteDe(transaccion);
    const existencias = await prisma.existencia.findMany({
      where: {
        OR: [
          { productoId: { in: lineas.map(({ productoId }) => productoId) } },
          { toppingId: { in: lineas.flatMap(({ toppingIds }) => toppingIds) } },
        ],
      },
      select: { id: true, productoId: true, toppingId: true },
      orderBy: { id: 'asc' },
    });
    const faltantes = new Set<number>();
    const movimientos: MovimientoDeReserva[] = [];
    for (const { id, productoId, toppingId } of existencias) {
      const afectadas = lineas.filter(
        (linea) =>
          productoId === linea.productoId ||
          (toppingId !== null && linea.toppingIds.includes(toppingId)),
      );
      const cantidad = afectadas.reduce((total, linea) => total + linea.cantidad, 0);
      const { count } = await prisma.existencia.updateMany({
        where: { id, cantidad: { gte: cantidad } },
        data: { cantidad: { decrement: cantidad } },
      });
      if (count === 0) for (const { indice } of afectadas) faltantes.add(indice);
      else movimientos.push({ existenciaId: id, cantidad: -cantidad });
    }
    return faltantes.size ? { faltantes: [...faltantes].sort((a, b) => a - b) } : { movimientos };
  }

  async registrar(
    transaccion: Transaccion,
    negocioId: string,
    pedidoId: string,
    movimientos: MovimientoDeReserva[],
  ) {
    await clienteDe(transaccion).reserva.create({
      data: { negocioId, pedidoId, movimientos: { createMany: { data: movimientos } } },
    });
  }
}
