import type { TransaccionDeNegocio } from '../../../compartido/infraestructura/contexto-de-negocio';
import type { ClientePrisma } from '../../../compartido/infraestructura/prisma';
import {
  clienteDe,
  UnidadDeTrabajoPrisma,
} from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { ConsultaDeExistencias } from '../aplicacion/existencias-del-catalogo';
import type {
  DatosDeCarta,
  RepositorioDeCarta,
  SaborGuardado,
  TamanoGuardado,
  ToppingGuardado,
} from '../dominio/carta/carta';
import type { PreferenciasDeTema } from '../dominio/tema/tema';

const EN_ORDEN = [{ orden: 'asc' }, { id: 'asc' }] as const;

export class RepositorioDeCartaPrisma implements RepositorioDeCarta {
  private readonly trabajo: UnidadDeTrabajoPrisma;

  constructor(
    prisma: ClientePrisma,
    private readonly existencias: ConsultaDeExistencias,
  ) {
    this.trabajo = new UnidadDeTrabajoPrisma(prisma, true);
  }

  leer(negocioId: string): Promise<DatosDeCarta> {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      const datos = await leerCatalogo(clienteDe(tx), negocioId);
      const agotados = (await this.existencias.activas(tx)).filter(
        ({ cantidad }) => cantidad === 0,
      );
      return {
        ...datos,
        productosAgotados: new Set(
          agotados.flatMap(({ productoId }) => (productoId ? [productoId] : [])),
        ),
        toppingsAgotados: new Set(
          agotados.flatMap(({ toppingId }) => (toppingId ? [toppingId] : [])),
        ),
      };
    });
  }
}

async function leerCatalogo(
  transaccion: TransaccionDeNegocio,
  negocioId: string,
): Promise<DatosDeCarta> {
  const tema = await transaccion.temaDeCarta.findUnique({ where: { negocioId } });
  const secciones = await transaccion.seccion.findMany({
    where: { negocioId, visible: true },
    orderBy: [...EN_ORDEN],
    select: { id: true, nombre: true },
  });
  const productos = await transaccion.producto.findMany({
    where: { negocioId, visible: true },
    orderBy: [{ seccionId: 'asc' }, ...EN_ORDEN],
    select: {
      id: true,
      seccionId: true,
      nombre: true,
      descripcion: true,
      foto: true,
      disponible: true,
    },
  });
  const tamanos = await transaccion.tamano.findMany({
    where: { negocioId },
    orderBy: [{ productoId: 'asc' }, ...EN_ORDEN],
    select: {
      id: true,
      productoId: true,
      nombre: true,
      precioCentimos: true,
      saboresMaximos: true,
      disponible: true,
    },
  });
  const sabores = await transaccion.productoSabor.findMany({
    where: { negocioId },
    orderBy: [{ sabor: { orden: 'asc' } }, { saborId: 'asc' }],
    select: {
      productoId: true,
      sabor: { select: { id: true, nombre: true, foto: true, disponible: true } },
    },
  });
  const toppings = await transaccion.productoTopping.findMany({
    where: { negocioId },
    orderBy: [{ topping: { orden: 'asc' } }, { toppingId: 'asc' }],
    select: {
      productoId: true,
      incluido: true,
      topping: { select: { id: true, nombre: true, precioCentimos: true, disponible: true } },
    },
  });

  const tamanosDe = agrupar(tamanos, ({ productoId, ...tamano }): TamanoGuardado => tamano);
  const saboresDe = agrupar(sabores, ({ sabor }): SaborGuardado => sabor);
  const toppingsDe = agrupar(
    toppings,
    ({ incluido, topping }): ToppingGuardado => ({ ...topping, incluido }),
  );

  return {
    tema: tema ? preferenciasDe(tema) : null,
    fotoDeFondo: tema?.fotoDeFondo ?? null,
    platoDePortada: tema?.platoDePortada ?? null,
    secciones: secciones.map((seccion) => ({
      ...seccion,
      productos: productos
        .filter(({ seccionId }) => seccionId === seccion.id)
        .map(({ seccionId, ...producto }) => ({
          ...producto,
          tamanos: tamanosDe.get(producto.id) ?? [],
          sabores: saboresDe.get(producto.id) ?? [],
          toppings: toppingsDe.get(producto.id) ?? [],
        })),
    })),
  };
}

function agrupar<T extends { productoId: string }, R>(
  filas: T[],
  convertir: (fila: T) => R,
): Map<string, R[]> {
  const grupos = new Map<string, R[]>();
  for (const fila of filas) {
    grupos.set(fila.productoId, [...(grupos.get(fila.productoId) ?? []), convertir(fila)]);
  }
  return grupos;
}

export function preferenciasDe(tema: {
  paleta: NonNullable<PreferenciasDeTema['paleta']> | null;
  colorFondo: string | null;
  colorMarca: string | null;
  colorAcento: string | null;
  tipografia: NonNullable<PreferenciasDeTema['tipografia']> | null;
  formaDeFoto: NonNullable<PreferenciasDeTema['formaDeFoto']> | null;
  estiloDeFondo: NonNullable<PreferenciasDeTema['estiloDeFondo']> | null;
}): PreferenciasDeTema {
  return {
    paleta: tema.paleta ?? undefined,
    colores: {
      fondo: tema.colorFondo ?? undefined,
      marca: tema.colorMarca ?? undefined,
      acento: tema.colorAcento ?? undefined,
    },
    tipografia: tema.tipografia ?? undefined,
    formaDeFoto: tema.formaDeFoto ?? undefined,
    estiloDeFondo: tema.estiloDeFondo ?? undefined,
  };
}
