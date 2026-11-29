import type { ProductoDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { TarjetaDeProducto } from './tarjeta-de-producto';

export function RejillaDeSeccion({
  productos,
  fotoPrioritaria,
  alElegir,
}: {
  productos: ProductoDeCarta[];
  fotoPrioritaria?: string;
  alElegir?: (id: string, boton: HTMLButtonElement) => void;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-11 lg:grid-cols-3 lg:gap-y-14">
      {productos.map((producto, indice) => (
        <li
          key={producto.id}
          className={unirClases(
            indice === 0 && 'col-span-2 mb-1 sm:mb-3 lg:col-span-3',
            fotoPrioritaria !== producto.id && 'aparecer',
          )}
        >
          <TarjetaDeProducto
            producto={producto}
            destacada={indice === 0}
            prioritaria={fotoPrioritaria ? fotoPrioritaria === producto.id : undefined}
            alElegir={alElegir}
          />
        </li>
      ))}
    </ul>
  );
}
