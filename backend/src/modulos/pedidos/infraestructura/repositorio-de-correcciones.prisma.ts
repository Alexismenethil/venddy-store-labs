import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { RepositorioDeCorrecciones } from '../aplicacion/corregir-pedido.caso-uso';
import type { EstadoDePedido } from '../dominio/comanda';

export class RepositorioDeCorreccionesPrisma implements RepositorioDeCorrecciones {
  async ver(tx: Transaccion, id: string) {
    const fila = await clienteDe(tx).pedido.findFirstOrThrow({
      where: { id },
      select: {
        cobroId: true,
        lineas: {
          orderBy: { indice: 'asc' },
          select: {
            indice: true,
            cantidad: true,
            cantidadRetirada: true,
            productoId: true,
            toppings: true,
            estacionId: true,
            precioUnitarioCentimos: true,
          },
        },
      },
    });
    return {
      cobroId: fila.cobroId,
      lineas: fila.lineas.map(({ cantidad, cantidadRetirada, toppings, ...linea }) => ({
        ...linea,
        cantidad: cantidad - cantidadRetirada,
        toppingIds: (toppings as unknown as { id: string }[]).map(({ id }) => id),
      })),
    };
  }

  async retirar(
    tx: Transaccion,
    { subtotalCentimos, ...datos }: Parameters<RepositorioDeCorrecciones['retirar']>[1],
  ) {
    const db = clienteDe(tx);
    await db.lineaDePedido.update({
      where: {
        negocioId_pedidoId_indice: {
          negocioId: datos.negocioId,
          pedidoId: datos.pedidoId,
          indice: datos.indice,
        },
      },
      data: { cantidadRetirada: { increment: datos.cantidad }, subtotalCentimos },
    });
    return (await db.retiroDePedido.create({ data: datos, select: { id: true } })).id;
  }

  async anularComanda(tx: Transaccion, id: string) {
    await clienteDe(tx).comanda.update({ where: { id }, data: { estado: 'anulada' } });
  }

  async guardarPedido(
    tx: Transaccion,
    id: string,
    estado: EstadoDePedido,
    totalCentimos: bigint,
    anulacion?: { motivo: string; personalId: string },
  ) {
    const db = clienteDe(tx);
    if (anulacion) {
      await db.$executeRaw`
        UPDATE pedidos SET estado = 'anulado', total_centimos = ${totalCentimos}, anulado_en = clock_timestamp(),
          anulado_por_id = ${anulacion.personalId}::uuid, motivo_de_anulacion = ${anulacion.motivo}
        WHERE id = ${id}::uuid`;
    } else {
      await db.$executeRaw`UPDATE pedidos SET estado = ${estado}::estado_de_pedido, total_centimos = ${totalCentimos} WHERE id = ${id}::uuid`;
    }
  }
}
