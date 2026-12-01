import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { Prisma } from '../../../generated/prisma/client';
import type { DatosDelCliente, PedidoGuardado, RepositorioDePedidos } from '../aplicacion/puertos';
import type { Mesa } from '../dominio/mesa';
import type { LineaDePedido, Pedido } from '../dominio/pedido';

export const CON_LINEAS = { lineas: { orderBy: { indice: 'asc' } } } as const;
type FilaDePedido = Prisma.PedidoGetPayload<{ include: typeof CON_LINEAS }>;

export function convertirPedido(fila: FilaDePedido): PedidoGuardado {
  return {
    id: fila.id,
    numero: fila.numero,
    estado: fila.estado,
    mesa: fila.mesaNombre,
    cliente: { nombre: fila.clienteNombre },
    consumo: fila.consumo,
    totalCentimos: Number(fila.totalCentimos),
    recibidoEn: fila.recibidoEn.toISOString(),
    lineas: fila.lineas
      .filter(({ cantidad, cantidadRetirada }) => cantidad > cantidadRetirada)
      .map(
        ({
          negocioId: _negocio,
          pedidoId: _pedido,
          estacionId: _estacion,
          foto: _foto,
          cantidad,
          cantidadRetirada,
          precioUnitarioCentimos,
          subtotalCentimos,
          sabores,
          toppings,
          ...linea
        }) => ({
          ...linea,
          cantidad: cantidad - cantidadRetirada,
          precioUnitarioCentimos: Number(precioUnitarioCentimos),
          subtotalCentimos: Number(subtotalCentimos),
          sabores: sabores as unknown as LineaDePedido['sabores'],
          toppings: toppings as unknown as LineaDePedido['toppings'],
        }),
      ),
  };
}

export class RepositorioDePedidosPrisma implements RepositorioDePedidos {
  async guardar(
    transaccion: Transaccion,
    negocioId: string,
    mesa: Mesa,
    pedido: Pedido,
    ubicaciones: ReadonlyMap<string, { estacionId: string; foto: string | null }>,
    cliente: DatosDelCliente,
  ) {
    const prisma = clienteDe(transaccion);
    const [contador] = await prisma.$queryRaw<{ ultimo: number }[]>`
      INSERT INTO contadores_de_pedidos (negocio_id, ultimo) VALUES (${negocioId}::uuid, 1)
      ON CONFLICT (negocio_id) DO UPDATE SET ultimo = contadores_de_pedidos.ultimo + 1
      RETURNING ultimo`;
    if (!contador) throw new Error('No se generó el número del pedido.');

    const lineas = pedido.lineas.map((linea) => {
      const ubicacion = ubicaciones.get(linea.productoId);
      if (!ubicacion) throw new Error('La línea del pedido carece de estación.');
      return { ...linea, ...ubicacion };
    });
    const fila = await prisma.pedido.create({
      data: {
        negocioId,
        mesaId: mesa.id,
        mesaNombre: mesa.nombre,
        clienteNombre: cliente.nombre,
        consumo: cliente.consumo,
        clienteId: cliente.clienteId,
        numero: contador.ultimo,
        totalCentimos: BigInt(pedido.totalCentimos),
        lineas: {
          createMany: {
            data: lineas.map(({ precioUnitarioCentimos, subtotalCentimos, ...linea }) => ({
              ...linea,
              sabores: linea.sabores.map((opcion) => ({ ...opcion })),
              toppings: linea.toppings.map((opcion) => ({ ...opcion })),
              precioUnitarioCentimos: BigInt(precioUnitarioCentimos),
              subtotalCentimos: BigInt(subtotalCentimos),
            })),
          },
        },
      },
      include: CON_LINEAS,
    });
    const comandas = await prisma.comanda.createManyAndReturn({
      data: [...new Set(lineas.map(({ estacionId }) => estacionId))].map((estacionId) => ({
        negocioId,
        pedidoId: fila.id,
        estacionId,
      })),
      select: { id: true, pedidoId: true, estacionId: true, estado: true },
    });
    return {
      pedido: convertirPedido(fila),
      comandas: comandas.map(({ id: comandaId, ...comanda }) => ({
        comandaId,
        ...comanda,
        numero: fila.numero,
      })),
    };
  }

  async buscar(transaccion: Transaccion, pedidoId: string) {
    const fila = await clienteDe(transaccion).pedido.findFirst({
      where: { id: pedidoId },
      include: CON_LINEAS,
    });
    return fila ? convertirPedido(fila) : null;
  }

  async reclamar(transaccion: Transaccion, negocioId: string, clave: string, huella: string) {
    const prisma = clienteDe(transaccion);
    await prisma.$executeRaw`
      DELETE FROM claves_de_idempotencia
      WHERE negocio_id = ${negocioId}::uuid AND clave = ${clave}::uuid AND vence_en <= clock_timestamp()`;
    const insercion = await prisma.$executeRaw`
      INSERT INTO claves_de_idempotencia (negocio_id, clave, huella, vence_en)
      VALUES (${negocioId}::uuid, ${clave}::uuid, ${huella}, clock_timestamp() + interval '24 hours')
      ON CONFLICT (negocio_id, clave) DO NOTHING`;
    if (insercion === 1) return null;
    return prisma.claveDeIdempotencia.findUniqueOrThrow({
      where: { negocioId_clave: { negocioId, clave } },
      select: { huella: true, pedidoId: true },
    });
  }

  async completar(transaccion: Transaccion, negocioId: string, clave: string, pedidoId: string) {
    await clienteDe(transaccion).claveDeIdempotencia.update({
      where: { negocioId_clave: { negocioId, clave } },
      data: { pedidoId },
    });
  }
}
