import type { ErrorDeDominio as ErrorDelRecurso } from '../../../compartido/dominio/errores';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { TransaccionDeNegocio } from '../../../compartido/infraestructura/contexto-de-negocio';
import type { Prisma } from '../../../generated/prisma/client';
import type { ResumenDeExistencia } from '../aplicacion/existencias-del-catalogo';
import { resolverTema } from '../dominio/tema/tema';
import { preferenciasDe } from './repositorio-de-carta.prisma';

export const EN_ORDEN = [{ orden: 'asc' }, { id: 'asc' }] as const;
export const camposDeSeccion = { id: true, nombre: true, orden: true, visible: true } as const;
export const camposDeSabor = {
  id: true,
  nombre: true,
  orden: true,
  disponible: true,
  foto: true,
} as const;
export const camposDeTopping = {
  id: true,
  nombre: true,
  orden: true,
  disponible: true,
  precioCentimos: true,
} as const;
export const camposDeProducto = {
  id: true,
  seccionId: true,
  nombre: true,
  descripcion: true,
  foto: true,
  orden: true,
  version: true,
  disponible: true,
  visible: true,
  tamanos: {
    orderBy: [...EN_ORDEN],
    select: {
      id: true,
      nombre: true,
      precioCentimos: true,
      saboresMaximos: true,
      disponible: true,
    },
  },
  sabores: { select: { saborId: true }, orderBy: { saborId: 'asc' } },
  toppings: { select: { toppingId: true, incluido: true }, orderBy: { toppingId: 'asc' } },
} satisfies Prisma.ProductoSelect;

export function presentarProducto(
  {
    sabores,
    toppings,
    ...producto
  }: Prisma.ProductoGetPayload<{ select: typeof camposDeProducto }>,
  stock: { id: string; cantidad: number } | null,
) {
  return {
    ...producto,
    stock,
    saborIds: sabores.map(({ saborId }) => saborId),
    toppings: toppings.map(({ toppingId: id, incluido }) => ({ id, incluido })),
  };
}

export function noEncontrado(tipo: 'seccion' | 'producto' | 'opcion'): ErrorDelRecurso {
  const codigos = {
    seccion: 'seccion-no-encontrada',
    producto: 'producto-no-encontrado',
    opcion: 'opcion-no-encontrada',
  };
  return new ErrorDeDominio(
    'no-encontrado',
    codigos[tipo],
    'No se encontró ese elemento en el catálogo del negocio.',
  );
}

export async function aparienciaDe(db: TransaccionDeNegocio, negocioId: string) {
  const negocio = await db.negocio.findUniqueOrThrow({
    where: { id: negocioId },
    select: { tipo: true },
  });
  const registro = await db.temaDeCarta.findUnique({ where: { negocioId } });
  const preferencias = registro ? preferenciasDe(registro) : {};
  return {
    preferencias,
    ...resolverTema(preferencias, negocio.tipo),
    fotoDeFondo: registro?.fotoDeFondo ?? null,
  };
}

export function stockPorArticulo(
  existencias: ResumenDeExistencia[],
  tipo: 'productoId' | 'toppingId',
) {
  return new Map(
    existencias.flatMap((e) =>
      e[tipo] ? [[e[tipo], { id: e.id, cantidad: e.cantidad }] as const] : [],
    ),
  );
}

export async function leerCatalogoAdministrado(
  db: TransaccionDeNegocio,
  negocioId: string,
  existencias: ResumenDeExistencia[],
) {
  const secciones = await db.seccion.findMany({
    orderBy: [...EN_ORDEN],
    select: {
      ...camposDeSeccion,
      productos: { orderBy: [...EN_ORDEN], select: camposDeProducto },
    },
  });
  const sabores = await db.sabor.findMany({ orderBy: [...EN_ORDEN], select: camposDeSabor });
  const toppings = await db.topping.findMany({ orderBy: [...EN_ORDEN], select: camposDeTopping });
  const productosConStock = stockPorArticulo(existencias, 'productoId');
  const toppingsConStock = stockPorArticulo(existencias, 'toppingId');
  return {
    secciones: secciones.map(({ productos, ...seccion }) => ({
      ...seccion,
      productos: productos.map((p) => presentarProducto(p, productosConStock.get(p.id) ?? null)),
    })),
    sabores,
    toppings: toppings.map((t) => ({ ...t, stock: toppingsConStock.get(t.id) ?? null })),
    apariencia: await aparienciaDe(db, negocioId),
  };
}
