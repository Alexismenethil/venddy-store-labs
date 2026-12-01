import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  LineaPorDevolver,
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

  async devolver(
    tx: Transaccion,
    negocioId: string,
    pedidoId: string,
    personalId: string,
    lineas: readonly LineaPorDevolver[],
  ) {
    if (lineas.length === 0) return;
    const prisma = clienteDe(tx);
    const originales = await prisma.movimientoDeExistencia.findMany({
      where: { motivo: 'reserva', reserva: { pedidoId } },
      orderBy: { existenciaId: 'asc' },
      select: {
        reservaId: true,
        existenciaId: true,
        existencia: { select: { productoId: true, toppingId: true } },
      },
    });
    for (const {
      reservaId,
      existenciaId,
      existencia: { productoId, toppingId },
    } of originales) {
      const devoluciones = lineas
        .filter(
          (linea) =>
            productoId === linea.productoId ||
            (toppingId !== null && linea.toppingIds.includes(toppingId)),
        )
        .map(({ origenId, cantidad }) => ({
          negocioId,
          reservaId,
          existenciaId,
          origenId,
          cantidad,
          personalId,
          motivo: 'devolucion',
        }));
      if (devoluciones.length === 0) continue;
      const insertadas = await prisma.movimientoDeExistencia.createManyAndReturn({
        data: devoluciones,
        skipDuplicates: true,
        select: { cantidad: true },
      });
      const incremento = insertadas.reduce((suma, { cantidad }) => suma + cantidad, 0);
      if (incremento > 0)
        await prisma.existencia.update({
          where: { id: existenciaId },
          data: { cantidad: { increment: incremento } },
        });
    }
  }
}
