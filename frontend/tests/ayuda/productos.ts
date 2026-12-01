import type { ProductoDeCarta } from '@/lib/api';

export function producto(datos: Partial<ProductoDeCarta> = {}): ProductoDeCarta {
  return {
    id: 'crepe-de-fresa',
    nombre: 'Crepe de fresa',
    descripcion: null,
    desdeCentimos: 1250,
    tamanos: [tamano(1250)],
    sabores: [],
    toppings: [],
    foto: '/demo/productos/crepe-de-fresa.webp',
    disponible: true,
    ...datos,
  };
}

export function tamano(
  precioCentimos: number,
  disponible = true,
): ProductoDeCarta['tamanos'][number] {
  return {
    id: String(precioCentimos),
    nombre: 'Personal',
    precioCentimos,
    saboresMaximos: 1,
    disponible,
  };
}
