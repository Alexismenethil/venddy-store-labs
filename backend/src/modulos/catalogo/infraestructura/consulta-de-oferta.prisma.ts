import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { ConsultaDeOferta, ProductoEnOferta } from '../aplicacion/consulta-de-oferta';

export class ConsultaDeOfertaPrisma implements ConsultaDeOferta {
  async leer(
    transaccion: Transaccion,
    ids: string[],
  ): Promise<ReadonlyMap<string, ProductoEnOferta>> {
    const productos = await clienteDe(transaccion).producto.findMany({
      where: { id: { in: ids }, visible: true, seccion: { visible: true } },
      select: {
        id: true,
        nombre: true,
        disponible: true,
        seccionId: true,
        foto: true,
        tamanos: {
          select: {
            id: true,
            nombre: true,
            disponible: true,
            precioCentimos: true,
            saboresMaximos: true,
          },
        },
        sabores: { select: { sabor: { select: { id: true, nombre: true, disponible: true } } } },
        toppings: {
          orderBy: { toppingId: 'asc' },
          select: {
            incluido: true,
            topping: { select: { id: true, nombre: true, precioCentimos: true, disponible: true } },
          },
        },
      },
    });
    return new Map(
      productos.map(({ sabores, toppings, ...producto }) => [
        producto.id,
        {
          ...producto,
          sabores: sabores.map(({ sabor }) => sabor),
          toppings: toppings.map(({ topping, incluido }) => ({ ...topping, incluido })),
        },
      ]),
    );
  }
}
