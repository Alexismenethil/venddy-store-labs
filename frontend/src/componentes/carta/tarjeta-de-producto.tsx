import { type MouseEvent, useId } from 'react';
import type { ProductoDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { FotoDeProducto } from './foto-de-producto';
import { Precio } from './precio';

interface Props {
  producto: ProductoDeCarta;
  destacada?: boolean;
  prioritaria?: boolean;
  alElegir?: (id: string, boton: HTMLButtonElement) => void;
}

export function TarjetaDeProducto({ producto, destacada = false, prioritaria, alElegir }: Props) {
  const id = useId();
  const { desdeCentimos } = producto;
  const tamanosDisponibles = producto.tamanos.filter((tamano) => tamano.disponible).length;
  const agotado = !producto.disponible || desdeCentimos === null || tamanosDisponibles === 0;

  function abrir(evento: MouseEvent<HTMLButtonElement>) {
    alElegir?.(producto.id, evento.currentTarget);
  }

  return (
    <article
      aria-labelledby={agotado ? `${id}-nombre ${id}-estado` : `${id}-nombre`}
      className={unirClases(
        'relative flex h-full flex-col gap-3',
        destacada && 'sm:grid sm:grid-cols-[minmax(0,20rem)_1fr] sm:items-center sm:gap-8',
      )}
    >
      <FotoDeProducto
        nombre={producto.nombre}
        foto={producto.foto}
        agotado={agotado}
        destacada={destacada}
        prioritaria={prioritaria}
      >
        {alElegir && (
          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-acento text-2xl text-sobre-acento"
          >
            +
          </span>
        )}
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
        {!agotado && desdeCentimos !== null && (
          <p className="mt-auto flex items-baseline gap-2 pt-3 text-marca-texto">
            <span aria-hidden="true" className="h-px flex-1 bg-linea" />
            <Precio
              centimos={desdeCentimos}
              className={destacada ? 'text-2xl' : 'text-lg'}
              desde={tamanosDisponibles > 1}
            />
          </p>
        )}
      </div>
      {alElegir && (
        <button
          id={`ver-producto-${producto.id}`}
          type="button"
          aria-label={`Ver ${producto.nombre}`}
          aria-haspopup="dialog"
          onClick={abrir}
          className="absolute inset-0 min-h-11 min-w-11 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marca"
        />
      )}
    </article>
  );
}
