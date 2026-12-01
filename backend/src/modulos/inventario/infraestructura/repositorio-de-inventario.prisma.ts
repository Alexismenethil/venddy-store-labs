import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { Prisma } from '../../../generated/prisma/client';
import type { ConsultaDeExistencias } from '../aplicacion/consulta-de-existencias';
import type {
  ActivacionDeStock,
  ExistenciaControlada,
  RepositorioDeInventario,
} from '../aplicacion/puertos';

const resumen = { id: true, productoId: true, toppingId: true, cantidad: true } as const;
const seleccion = {
  ...resumen,
  producto: { select: { nombre: true, foto: true } },
  topping: { select: { nombre: true } },
} as const;

function articulo({
  producto,
  topping,
  ...existencia
}: Prisma.ExistenciaGetPayload<{ select: typeof seleccion }>): ExistenciaControlada {
  return {
    ...existencia,
    nombre: producto?.nombre ?? topping?.nombre ?? '',
    foto: producto?.foto ?? null,
    tipo: producto ? 'producto' : 'topping',
  };
}

const camposDeMovimiento = {
  id: true,
  motivo: true,
  cantidad: true,
  nota: true,
  autor: true,
  pedidoNumero: true,
  creadoEn: true,
} as const;

function movimiento({
  motivo,
  ...campos
}: Prisma.MovimientoDeExistenciaGetPayload<{ select: typeof camposDeMovimiento }>) {
  return { ...campos, tipo: motivo };
}

export class RepositorioDeInventarioPrisma
  implements RepositorioDeInventario, ConsultaDeExistencias
{
  activas(tx: Transaccion) {
    return clienteDe(tx).existencia.findMany({ where: { activa: true }, select: resumen });
  }

  async tieneHistorial(tx: Transaccion, tipo: 'producto' | 'topping', id: string) {
    const where = tipo === 'producto' ? { productoId: id } : { toppingId: id };
    return Boolean(await clienteDe(tx).existencia.findFirst({ where, select: { id: true } }));
  }

  async listar(tx: Transaccion) {
    const registros = await clienteDe(tx).existencia.findMany({
      where: { activa: true },
      select: seleccion,
      orderBy: { id: 'asc' },
    });
    return registros.map(articulo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  async buscar(tx: Transaccion, id: string) {
    const fila = await clienteDe(tx).existencia.findUnique({ where: { id }, select: seleccion });
    return fila ? articulo(fila) : null;
  }

  async activar(
    tx: Transaccion,
    negocioId: string,
    { productoId, toppingId, cantidad }: ActivacionDeStock,
  ) {
    const db = clienteDe(tx);
    const filas = productoId
      ? await db.$queryRaw<{ id: string; delta: number }[]>`
          INSERT INTO existencias (negocio_id, producto_id, cantidad)
          SELECT ${negocioId}::uuid, id, ${cantidad}::int FROM productos WHERE id = ${productoId}::uuid
          ON CONFLICT (negocio_id, producto_id) DO UPDATE SET activa = true, cantidad = EXCLUDED.cantidad
          WHERE NOT existencias.activa RETURNING new.id, new.cantidad - coalesce(old.cantidad, 0) AS delta`
      : await db.$queryRaw<{ id: string; delta: number }[]>`
          INSERT INTO existencias (negocio_id, topping_id, cantidad)
          SELECT ${negocioId}::uuid, id, ${cantidad}::int FROM toppings WHERE id = ${toppingId}::uuid
          ON CONFLICT (negocio_id, topping_id) DO UPDATE SET activa = true, cantidad = EXCLUDED.cantidad
          WHERE NOT existencias.activa RETURNING new.id, new.cantidad - coalesce(old.cantidad, 0) AS delta`;
    if (filas[0]) {
      await db.$executeRaw`SET CONSTRAINTS existencias_negocio_id_producto_id_fkey, existencias_negocio_id_topping_id_fkey IMMEDIATE`;
      return filas[0];
    }
    const existe = productoId
      ? await db.producto.findUnique({ where: { id: productoId }, select: { id: true } })
      : await db.topping.findUnique({ where: { id: toppingId }, select: { id: true } });
    if (!existe)
      throw new ErrorDeDominio(
        'no-encontrado',
        productoId ? 'producto-no-encontrado' : 'opcion-no-encontrada',
        'El artículo no pertenece a este negocio.',
      );
    return null;
  }

  async desactivar(tx: Transaccion, id: string) {
    const { count } = await clienteDe(tx).existencia.updateMany({
      where: { id },
      data: { activa: false },
    });
    return count === 1;
  }

  async bloquearClave(tx: Transaccion, negocioId: string, clave: string) {
    await clienteDe(tx).$executeRaw`
      SELECT pg_advisory_xact_lock(hashtextextended(${`ajuste:${negocioId}:${clave}`}, 0))`;
  }

  async bloquear(tx: Transaccion, id: string) {
    const [fila] = await clienteDe(tx).$queryRaw<{ cantidad: number }[]>`
      SELECT cantidad FROM existencias WHERE id = ${id}::uuid AND activa FOR UPDATE`;
    return fila ?? null;
  }

  async buscarPorClave(tx: Transaccion, clave: string) {
    const fila = await clienteDe(tx).movimientoDeExistencia.findFirst({
      where: { clave },
      select: { ...camposDeMovimiento, huella: true },
    });
    if (!fila) return null;
    const { huella, ...campos } = fila;
    return { huella, movimiento: movimiento(campos) };
  }

  async cambiarCantidad(tx: Transaccion, id: string, cantidad: number) {
    await clienteDe(tx).existencia.update({ where: { id }, data: { cantidad } });
  }

  async registrar(tx: Transaccion, data: Parameters<RepositorioDeInventario['registrar']>[1]) {
    return movimiento(
      await clienteDe(tx).movimientoDeExistencia.create({ data, select: camposDeMovimiento }),
    );
  }

  async historial(tx: Transaccion, id: string, antes?: string) {
    const filas = await clienteDe(tx).movimientoDeExistencia.findMany({
      where: { existenciaId: id, ...(antes && { id: { lt: antes } }) },
      select: camposDeMovimiento,
      orderBy: { id: 'desc' },
      take: 51,
    });
    return filas.map(movimiento);
  }
}
