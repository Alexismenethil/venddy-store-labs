import { type MouseEvent, useId } from 'react';
import { IconoMas } from '@/componentes/ui/iconos';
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
        'group relative flex h-full flex-col',
        destacada &&
          'sm:grid sm:grid-cols-[minmax(0,20rem)_1fr] sm:items-center sm:gap-10 lg:grid-cols-[minmax(0,24rem)_1fr] lg:gap-14',
      )}
    >
      <FotoDeProducto
        nombre={producto.nombre}
        foto={producto.foto}
        agotado={agotado}
        destacada={destacada}
        prioritaria={prioritaria}
      >
        {alElegir && !agotado && (
          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-acento text-sobre-acento shadow-media transition-transform duration-300 ease-liquido group-hover:scale-110 group-active:scale-95"
          >
            <IconoMas className="size-4.5" strokeWidth={2.4} />
          </span>
        )}
        {agotado && (
          <span className="absolute inset-0 grid place-items-center bg-fondo/55 backdrop-blur-[2px]">
            <span
              id={`${id}-estado`}
              className="rotulo rounded-full bg-tinta px-3.5 py-1.5 text-fondo"
            >
              Agotado
            </span>
          </span>
        )}
      </FotoDeProducto>
      <div className={unirClases('flex flex-1 flex-col', destacada ? 'mt-4 sm:mt-0' : 'mt-3.5')}>
        <h3
          id={`${id}-nombre`}
          className={unirClases(
            'font-display text-tinta',
            destacada ? 'text-tema sm:text-4xl sm:leading-[1.05]' : 'line-clamp-2 text-voz',
          )}
        >
          {producto.nombre}
        </h3>
        {destacada && producto.descripcion && (
          <p className="mt-2 line-clamp-3 max-w-[42ch] font-display text-realce italic leading-relaxed text-tinta-suave sm:mt-3 sm:text-voz sm:leading-relaxed">
            {producto.descripcion}
          </p>
        )}
        {!agotado && desdeCentimos !== null && (
          <p
            className={unirClases(
              'flex items-baseline gap-1.5',
              destacada ? 'mt-5 max-w-88' : 'mt-auto pt-2.5',
            )}
          >
            {tamanosDisponibles > 1 && (
              <>
                <span className="rotulo shrink-0 text-tinta-suave">Desde</span>{' '}
              </>
            )}
            <span aria-hidden="true" className="h-px min-w-3 flex-1 -translate-y-1 bg-hilo" />{' '}
            <Precio
              centimos={desdeCentimos}
              className={unirClases(
                'shrink-0 font-semibold leading-none text-tinta',
                destacada ? 'text-cifra' : 'text-realce',
              )}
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
          className="absolute inset-0 z-10 min-h-11 min-w-11 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acento"
        />
      )}
    </article>
  );
}
