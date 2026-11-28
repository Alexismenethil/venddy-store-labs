import type { ProductoDeCarta } from '@/componentes/carta/tipos';

export function producto(datos: Partial<ProductoDeCarta> = {}): ProductoDeCarta {
  return {
    id: 'crepe-de-fresa',
    nombre: 'Crepe de fresa',
    precioCentimos: 1250,
    foto: '/demo/productos/crepe-de-fresa.webp',
    disponible: true,
    ...datos,
  };
}
