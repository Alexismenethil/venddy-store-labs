import { useId } from 'react';
import { unirClases } from '@/lib/clases';
import { FotoDeProducto } from './foto-de-producto';
import { Precio } from './precio';
import type { ProductoDeCarta } from './tipos';

interface Props {
  producto: ProductoDeCarta;
  destacada?: boolean;
}

export function TarjetaDeProducto({ producto, destacada = false }: Props) {
  const id = useId();
  const agotado = !producto.disponible;

  return (
    <article
      aria-labelledby={agotado ? `${id}-nombre ${id}-estado` : `${id}-nombre`}
      className={unirClases(
        'flex h-full flex-col gap-3',
        destacada && 'sm:grid sm:grid-cols-[minmax(0,20rem)_1fr] sm:items-center sm:gap-8',
      )}
    >
      <FotoDeProducto
        nombre={producto.nombre}
        foto={producto.foto}
        agotado={agotado}
        destacada={destacada}
      >
        {agotado && (
          <span
            id={`${id}-estado`}
            className="absolute bottom-3 left-3 rounded-full bg-tinta px-3 py-1 text-xs font-semibold uppercase tracking-wider text-fondo"
          >
            Agotado
          </span>
        )}
      </FotoDeProducto>
      <div className="flex flex-1 flex-col">
        <h3
          id={`${id}-nombre`}
          className={unirClases(
            'font-display text-tinta text-balance',
            destacada ? 'text-2xl sm:text-3xl' : 'text-lg leading-snug',
          )}
        >
          {producto.nombre}
        </h3>
        {destacada && producto.descripcion && (
          <p className="mt-2 max-w-prose font-display text-lg italic leading-relaxed text-tinta-suave">
            {producto.descripcion}
          </p>
        )}
        <p className="mt-auto flex items-baseline gap-2 pt-3">
          <span aria-hidden="true" className="h-px flex-1 bg-linea" />
          <Precio
            centimos={producto.precioCentimos}
            className={unirClases(
              destacada ? 'text-2xl' : 'text-lg',
              agotado ? 'text-tinta-suave' : 'text-marca-texto',
            )}
          />
        </p>
      </div>
    </article>
  );
}
