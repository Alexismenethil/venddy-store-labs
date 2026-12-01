'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Precio } from '@/componentes/carta/precio';
import { IconoBolsa, IconoSiguiente } from '@/componentes/ui/iconos';
import { unirClases } from '@/lib/clases';
import { usePedido } from './pedido-de-la-pestana';

export function BarraDelPedido() {
  const { lineas, pedidos, cantidad, total, abrirHoja, aviso } = usePedido();
  const recibiendo = useAlCrecer(cantidad);
  const caras = lineas.filter(({ foto }) => foto).slice(-2);

  return (
    <>
      <span aria-live="polite" className="sr-only">
        {aviso}
      </span>
      {(cantidad > 0 || pedidos.length > 0) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center bg-linear-to-t from-fondo via-fondo/85 to-transparent px-margen pt-10 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={(e) => abrirHoja(e.currentTarget)}
            className={unirClases(
              'entra group pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-full bg-marca py-2.5 pr-4 pl-2.5 text-left text-sobre-marca shadow-flotante',
              'transition-[scale] duration-300 ease-liquido active:scale-[0.975]',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento',
              recibiendo && 'scale-x-[1.025] scale-y-[0.94]',
            )}
          >
            {caras.length > 0 ? (
              <span aria-hidden="true" className="flex shrink-0 items-center pl-3">
                {caras.map(
                  ({ foto, id }) =>
                    foto && (
                      <Image
                        key={id}
                        src={foto}
                        alt=""
                        width={40}
                        height={40}
                        className="-ml-3 size-10 rounded-full object-cover ring-2 ring-marca"
                      />
                    ),
                )}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-sobre-marca/15"
              >
                <IconoBolsa className="size-5" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-realce leading-tight">
                {cantidad > 0 ? 'Ver mi pedido' : 'Mis pedidos'}
              </span>
              {cantidad > 0 && (
                <span className="mt-0.5 block truncate text-sello font-bold uppercase tracking-[0.13em]">
                  {cantidad} {cantidad === 1 ? 'producto' : 'productos'}
                </span>
              )}
            </span>
            {cantidad > 0 && (
              <Precio centimos={total} className="shrink-0 text-voz font-semibold leading-none" />
            )}
            <IconoSiguiente className="size-4 shrink-0 transition-transform duration-300 ease-liquido group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </>
  );
}

function useAlCrecer(cantidad: number) {
  const [creciendo, setCreciendo] = useState(false);
  const anterior = useRef(cantidad);

  useEffect(() => {
    const crecio = cantidad > anterior.current;
    anterior.current = cantidad;
    if (!crecio) return;
    setCreciendo(true);
    const reloj = window.setTimeout(() => setCreciendo(false), 440);
    return () => window.clearTimeout(reloj);
  }, [cantidad]);

  return creciendo;
}
