import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  ComandaDelTablero,
  ComandaGuardada,
  LineaDeComanda,
  PedidoEnCocina,
  RepositorioDeComandas,
} from '../aplicacion/puertos-de-cocina';
import type { EstadoDePedido } from '../dominio/comanda';

const DATOS = {
  id: true,
  pedidoId: true,
  estacionId: true,
  estado: true,
  vistaEn: true,
  listaEn: true,
} as const;

type FilaDeTablero = Omit<ComandaDelTablero, 'creadaEn' | 'vistaEn' | 'listaEn' | 'lineas'> & {
  creadaEn: Date;
  vistaEn: Date | null;
  listaEn: Date | null;
};

type FilaDeLinea = Omit<LineaDeComanda, 'sabores' | 'extras'> & {
  comandaId: string;
  sabores: { nombre: string }[];
  toppings: { nombre: string; incluido: boolean }[];
};

export class RepositorioDeComandasPrisma implements RepositorioDeComandas {
  async ahora(tx: Transaccion) {
    const filas = await clienteDe(tx).$queryRaw<
      { ahora: Date }[]
    >`SELECT clock_timestamp() AS ahora`;
    if (!filas[0]) throw new Error('La base de datos no devolvió la hora.');
    return filas[0].ahora;
  }

  async tablero(tx: Transaccion, estaciones: string[], ahora: Date) {
    if (estaciones.length === 0) return [];
    const db = clienteDe(tx);
    const comandas = await db.$queryRaw<FilaDeTablero[]>`
      WITH visibles AS (
        SELECT c.id, c.pedido_id, c.estacion_id, c.estado, c.creada_en, c.vista_en, c.lista_en,
          p.numero, p.mesa_nombre, p.cliente_nombre, p.consumo, p.estado AS estado_pedido, e.nombre::text AS estacion
        FROM comandas c JOIN pedidos p ON (p.negocio_id, p.id) = (c.negocio_id, c.pedido_id)
        JOIN estaciones e ON (e.negocio_id, e.id) = (c.negocio_id, c.estacion_id)
        WHERE c.estacion_id = ANY(${estaciones}::uuid[]) AND p.estado <> 'anulado'
          AND (c.estado = 'pendiente' OR (c.estado = 'lista' AND c.lista_en > ${ahora}::timestamptz - interval '12 hours'))
      ), faltantes AS (
        SELECT c.pedido_id, array_agg(e.nombre::text ORDER BY e.orden) AS nombres
        FROM comandas c JOIN estaciones e ON (e.negocio_id, e.id) = (c.negocio_id, c.estacion_id)
        WHERE c.estado = 'pendiente' AND c.pedido_id IN (SELECT pedido_id FROM visibles)
        GROUP BY c.pedido_id
      )
      SELECT v.id, v.pedido_id AS "pedidoId", v.estacion_id AS "estacionId", v.numero,
        v.mesa_nombre AS mesa, v.cliente_nombre AS cliente, v.consumo::text AS consumo,
        v.estado, v.estado_pedido AS "estadoPedido",
        v.creada_en AS "creadaEn", v.vista_en AS "vistaEn", v.lista_en AS "listaEn",
        array_remove(COALESCE(f.nombres, ARRAY[]::text[]), v.estacion) AS faltan
      FROM visibles v LEFT JOIN faltantes f USING (pedido_id) ORDER BY v.creada_en, v.id`;
    if (comandas.length === 0) return [];
    const filas = await db.$queryRaw<FilaDeLinea[]>`
      SELECT c.id AS "comandaId", l.indice, l.cantidad - l.cantidad_retirada AS cantidad, l.producto, l.tamano, l.sabores,
        l.toppings, l.nota, l.foto
      FROM comandas c JOIN lineas_de_pedido l
        ON (l.negocio_id, l.pedido_id, l.estacion_id) = (c.negocio_id, c.pedido_id, c.estacion_id)
      WHERE c.id = ANY(${comandas.map(({ id }) => id)}::uuid[]) AND l.cantidad > l.cantidad_retirada ORDER BY l.indice`;
    const grupos = new Map<string, LineaDeComanda[]>();
    for (const { comandaId, sabores, toppings, ...linea } of filas) {
      const lineas = grupos.get(comandaId) ?? [];
      lineas.push({
        ...linea,
        sabores: sabores.map(({ nombre }) => nombre),
        extras: toppings.filter(({ incluido }) => !incluido).map(({ nombre }) => nombre),
      });
      grupos.set(comandaId, lineas);
    }
    return comandas.map(({ creadaEn, vistaEn, listaEn, ...comanda }) => ({
      ...comanda,
      creadaEn: creadaEn.toISOString(),
      vistaEn: vistaEn?.toISOString() ?? null,
      listaEn: listaEn?.toISOString() ?? null,
      lineas: grupos.get(comanda.id) ?? [],
    }));
  }

  encontrar(tx: Transaccion, ids: string[], estaciones: string[]) {
    return clienteDe(tx).comanda.findMany({
      where: { id: { in: ids }, estacionId: { in: estaciones } },
      select: DATOS,
    });
  }

  bloquearPedidos(tx: Transaccion, ids: string[]) {
    return clienteDe(tx).$queryRaw<PedidoEnCocina[]>`
      SELECT id, numero, estado FROM pedidos WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR UPDATE`;
  }

  delPedido(tx: Transaccion, id: string) {
    return clienteDe(tx).comanda.findMany({ where: { pedidoId: id }, select: DATOS });
  }

  async marcarVistas(tx: Transaccion, ids: string[], ahora: Date) {
    await clienteDe(tx).comanda.updateMany({
      where: { id: { in: ids }, vistaEn: null },
      data: { vistaEn: ahora },
    });
  }

  cambiar(
    tx: Transaccion,
    id: string,
    destino: Pick<ComandaGuardada, 'estado' | 'vistaEn' | 'listaEn'>,
  ) {
    return clienteDe(tx).comanda.update({ where: { id }, data: destino, select: DATOS });
  }

  async cambiarPedido(tx: Transaccion, id: string, estado: EstadoDePedido) {
    await clienteDe(tx)
      .$executeRaw`UPDATE pedidos SET estado = ${estado}::estado_de_pedido WHERE id = ${id}::uuid`;
  }
}
