import { IconoMas, IconoMenos } from '@/componentes/ui/iconos';
import { unirClases } from '@/lib/clases';
import { MAXIMO_POR_LINEA } from './tipos-de-pedido';

export function SelectorDeCantidad({
  cantidad,
  alCambiar,
  deshabilitado,
  compacto = false,
}: {
  cantidad: number;
  alCambiar: (cantidad: number) => void;
  deshabilitado?: boolean;
  compacto?: boolean;
}) {
  const boton = unirClases(
    'toque grid place-items-center text-marca-texto transition-[scale,background-color] duration-200 active:scale-90 disabled:text-tinta-suave disabled:active:scale-100',
    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-acento',
    compacto ? 'size-8 rounded-full hover:bg-marca/10' : 'size-11 rounded-[0.85rem] bg-marca/10',
  );
  return (
    <fieldset
      className={unirClases(
        'inline-flex items-center bg-superficie shadow-suave ring-1 ring-linea',
        compacto ? 'gap-0.5 rounded-full p-0.5' : 'gap-1 rounded-[1.1rem] p-1',
      )}
    >
      <legend className="sr-only">Cantidad</legend>
      <button
        type="button"
        className={boton}
        aria-label="Disminuir cantidad"
        disabled={deshabilitado || cantidad <= 1}
        onClick={() => alCambiar(cantidad - 1)}
      >
        <IconoMenos className="size-4" />
      </button>
      <span
        role="status"
        className={unirClases(
          'text-center font-bold tabular-nums text-tinta',
          compacto ? 'w-6 text-apoyo' : 'w-10 text-realce',
        )}
      >
        {cantidad}
      </span>
      <button
        type="button"
        className={boton}
        aria-label="Aumentar cantidad"
        disabled={deshabilitado || cantidad >= MAXIMO_POR_LINEA}
        onClick={() => alCambiar(cantidad + 1)}
      >
        <IconoMas className="size-4" />
      </button>
    </fieldset>
  );
}
