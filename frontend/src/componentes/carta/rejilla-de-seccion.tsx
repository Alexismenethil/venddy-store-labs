import { TarjetaDeProducto } from './tarjeta-de-producto';
import type { ProductoDeCarta } from './tipos';

export function RejillaDeSeccion({ productos }: { productos: ProductoDeCarta[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-12">
      {productos.map((producto, indice) => (
        <li key={producto.id} className={indice === 0 ? 'col-span-2 lg:col-span-3' : undefined}>
          <TarjetaDeProducto producto={producto} destacada={indice === 0} />
        </li>
      ))}
    </ul>
  );
}
