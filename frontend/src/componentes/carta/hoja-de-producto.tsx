'use client';

import Image from 'next/image';
import { useEffect, useId, useRef } from 'react';
import { OpcionesDeProducto } from '@/componentes/pedido/opciones-de-producto';
import type { LineaDeLaPestana } from '@/componentes/pedido/tipos-de-pedido';
import { IconoCerrar } from '@/componentes/ui/iconos';
import type { ProductoDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { FotoDeProducto } from './foto-de-producto';

type Props = {
  producto: ProductoDeCarta;
  alCerrar: () => void;
  alAgregar?: (linea: LineaDeLaPestana) => void;
  posicionDeLaCarta?: number;
};

export function HojaDeProducto({ producto, alCerrar, alAgregar, posicionDeLaCarta }: Props) {
  const hoja = useRef<HTMLDialogElement>(null);
  const titulo = useId();
  const hayQueElegir =
    producto.tamanos.length > 1 ||
    producto.sabores.length > 0 ||
    producto.toppings.some(({ incluido }) => !incluido);

  useEffect(() => {
    const dialogo = hoja.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    if (posicionDeLaCarta !== undefined) {
      window.scrollTo({ top: posicionDeLaCarta, behavior: 'instant' });
    }
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, [posicionDeLaCarta]);

  return (
    <dialog
      ref={hoja}
      aria-labelledby={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
      className="hoja fixed inset-x-0 top-auto bottom-0 m-0 max-h-[94dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-superficie text-tinta shadow-hoja backdrop:bg-noche/55 backdrop:backdrop-blur-[3px] sm:inset-0 sm:m-auto sm:max-h-[90dvh] sm:max-w-xl sm:rounded-[1.75rem]"
    >
      <div
        className={unirClases(
          'relative isolate overflow-hidden bg-marca text-luz',
          hayQueElegir
            ? 'aspect-7/6 max-h-[46dvh] sm:aspect-16/11 sm:max-h-none'
            : 'aspect-4/5 max-h-[58dvh] sm:aspect-4/3 sm:max-h-none',
        )}
      >
        {producto.foto ? (
          <Image
            src={producto.foto}
            alt=""
            fill
            sizes="(min-width: 640px) 36rem, 100vw"
            className="-z-20 object-cover"
          />
        ) : (
          <div className="absolute inset-0 -z-20 *:h-full">
            <FotoDeProducto nombre={producto.nombre} />
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-24 bg-linear-to-b from-noche/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-[72%] bg-linear-to-t from-noche/90 via-noche/50 to-transparent"
        />
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar producto"
          className="absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-noche/35 text-luz backdrop-blur-md transition-[scale,background-color] duration-200 hover:bg-noche/50 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-luz"
        >
          <IconoCerrar className="size-5" />
        </button>
        <div className="absolute inset-x-0 bottom-0 px-6 pb-10 sm:px-8">
          <p className="rotulo mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-noche/35 px-2.5 py-1 backdrop-blur-sm">
            <span
              aria-hidden="true"
              className={unirClases(
                'size-1.5 rounded-full',
                producto.disponible ? 'bg-acento' : 'bg-luz',
              )}
            />
            {producto.disponible ? 'Disponible' : 'Agotado'}
          </p>
          <h2 id={titulo} className="font-display text-[2.1rem] leading-[1.04]">
            {producto.nombre}
          </h2>
          {producto.descripcion && (
            <p className="mt-1.5 max-w-[44ch] text-apoyo leading-relaxed">{producto.descripcion}</p>
          )}
        </div>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-[calc(1.5rem+1px)] rounded-t-[1.75rem] bg-superficie"
        />
      </div>

      <OpcionesDeProducto producto={producto} alAgregar={alAgregar} />
    </dialog>
  );
}
