import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { Prisma } from '../../../generated/prisma/client';
import type {
  PeriodoDePedidos,
  ProductosVendidos,
  ProductoVendido,
} from '../aplicacion/contratos-de-reportes';

const enRango = (
  { desde, hasta, zonaHoraria }: PeriodoDePedidos,
  columna: Prisma.Sql,
) => Prisma.sql`
  ${columna} >= (${desde}::date)::timestamp AT TIME ZONE ${zonaHoraria}
  AND ${columna} < (${hasta}::date + 1)::timestamp AT TIME ZONE ${zonaHoraria}`;

export class ProductosVendidosPrisma implements ProductosVendidos {
  async productos(tx: Transaccion, periodo: PeriodoDePedidos, limite: number) {
    const filas = await clienteDe(tx).$queryRaw<
      {
        productoId: string;
        nombre: string;
        unidades: number;
        importe: bigint;
        foto: string | null;
      }[]
    >`
      SELECT l.producto_id AS "productoId",
        (array_agg(l.producto ORDER BY p.cobrado_en DESC))[1] AS nombre,
        (array_agg(l.foto ORDER BY p.cobrado_en DESC) FILTER (WHERE l.foto IS NOT NULL))[1] AS foto,
        sum(l.cantidad - l.cantidad_retirada)::int AS unidades, sum(l.subtotal_centimos)::int8 AS importe
      FROM pedidos p JOIN lineas_de_pedido l ON l.negocio_id = p.negocio_id AND l.pedido_id = p.id
      WHERE p.cobrado_en IS NOT NULL AND ${enRango(periodo, Prisma.sql`p.cobrado_en`)}
      GROUP BY l.producto_id
      HAVING sum(l.cantidad - l.cantidad_retirada) > 0
      ORDER BY importe DESC, unidades DESC
      LIMIT ${limite}`;
    return filas.map(
      ({ importe, ...producto }): ProductoVendido => ({
        ...producto,
        importeCentimos: Number(importe),
      }),
    );
  }

  async unidades(tx: Transaccion, periodo: PeriodoDePedidos) {
    const [fila] = await clienteDe(tx).$queryRaw<{ unidades: number }[]>`
      SELECT coalesce(sum(l.cantidad - l.cantidad_retirada), 0)::int AS unidades
      FROM pedidos p JOIN lineas_de_pedido l ON l.negocio_id = p.negocio_id AND l.pedido_id = p.id
      WHERE p.cobrado_en IS NOT NULL AND ${enRango(periodo, Prisma.sql`p.cobrado_en`)}`;
    return fila?.unidades ?? 0;
  }

  async anulados(tx: Transaccion, periodo: PeriodoDePedidos) {
    const [fila] = await clienteDe(tx).$queryRaw<{ pedidos: number; total: bigint }[]>`
      SELECT count(DISTINCT p.id)::int AS pedidos,
        coalesce(sum(l.precio_unitario_centimos * l.cantidad), 0)::int8 AS total
      FROM pedidos p JOIN lineas_de_pedido l ON l.negocio_id = p.negocio_id AND l.pedido_id = p.id
      WHERE p.anulado_en IS NOT NULL AND ${enRango(periodo, Prisma.sql`p.anulado_en`)}`;
    return { pedidos: fila?.pedidos ?? 0, totalCentimos: Number(fila?.total ?? 0) };
  }
}
