import type { TipoDeNegocio } from '../../../../compartido/dominio/tipo-de-negocio';
import { type PreferenciasDeTema, resolverTema, type TemaResuelto } from '../tema/tema';

export interface TamanoGuardado {
  id: string;
  nombre: string;
  precioCentimos: number;
  saboresMaximos: number;
  disponible: boolean;
}

export interface SaborGuardado {
  id: string;
  nombre: string;
  foto: string | null;
  disponible: boolean;
}

export interface ToppingGuardado {
  id: string;
  nombre: string;
  precioCentimos: number;
  incluido: boolean;
  disponible: boolean;
}

export interface ProductoGuardado {
  id: string;
  nombre: string;
  descripcion: string | null;
  foto: string | null;
  disponible: boolean;
  tamanos: TamanoGuardado[];
  sabores: SaborGuardado[];
  toppings: ToppingGuardado[];
}

export interface SeccionGuardada {
  id: string;
  nombre: string;
  productos: ProductoGuardado[];
}

export interface DatosDeCarta {
  tema: PreferenciasDeTema | null;
  fotoDeFondo: string | null;
  platoDePortada?: string | null;
  secciones: SeccionGuardada[];
  productosAgotados?: ReadonlySet<string>;
  toppingsAgotados?: ReadonlySet<string>;
}

export interface RepositorioDeCarta {
  leer(negocioId: string): Promise<DatosDeCarta>;
}

export interface ProductoDeCarta extends ProductoGuardado {
  desdeCentimos: number | null;
}

export interface CartaPublica {
  negocio: { nombre: string; subdominio: string };
  tema: TemaResuelto;
  fotoDeFondo: string | null;
  platoDePortada: string | null;
  secciones: { id: string; nombre: string; productos: ProductoDeCarta[] }[];
}

export function armarCarta(
  negocio: { nombre: string; subdominio: string; tipo: TipoDeNegocio },
  datos: DatosDeCarta,
): CartaPublica {
  return {
    negocio: { nombre: negocio.nombre, subdominio: negocio.subdominio },
    tema: resolverTema(datos.tema ?? {}).tema,
    fotoDeFondo: datos.fotoDeFondo,
    platoDePortada: datos.platoDePortada ?? null,
    secciones: datos.secciones
      .map(({ id, nombre, productos }) => ({
        id,
        nombre,
        productos: productos.map((producto) => armarProducto(producto, datos)),
      }))
      .filter(({ productos }) => productos.length > 0),
  };
}

function armarProducto(producto: ProductoGuardado, datos: DatosDeCarta): ProductoDeCarta {
  const precios = producto.tamanos
    .filter(({ disponible }) => disponible)
    .map(({ precioCentimos }) => precioCentimos);
  const desdeCentimos = precios.length > 0 ? Math.min(...precios) : null;
  const toppings = producto.toppings.map((topping) => ({
    ...topping,
    disponible: topping.disponible && !datos.toppingsAgotados?.has(topping.id),
  }));
  const disponible =
    producto.disponible &&
    desdeCentimos !== null &&
    !datos.productosAgotados?.has(producto.id) &&
    !toppings.some((topping) => topping.incluido && datos.toppingsAgotados?.has(topping.id));
  return { ...producto, toppings, disponible, desdeCentimos };
}
