import type { ProductoDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { TarjetaDeProducto } from './tarjeta-de-producto';

export function RejillaDeSeccion({
  productos,
  alElegir,
}: {
  productos: ProductoDeCarta[];
  alElegir?: (id: string, boton: HTMLButtonElement) => void;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-11 lg:grid-cols-3 lg:gap-y-14">
      {productos.map((producto, indice) => (
        <li
          key={producto.id}
          className={unirClases(
            'aparecer',
            indice === 0 && 'col-span-2 mb-1 sm:mb-3 lg:col-span-3',
          )}
        >
          <TarjetaDeProducto producto={producto} destacada={indice === 0} alElegir={alElegir} />
        </li>
      ))}
    </ul>
  );
}
