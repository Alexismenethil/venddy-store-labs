'use client';

import { BotonDeLaCuenta } from '@/componentes/cuenta/boton-de-la-cuenta';
import { unirClases } from '@/lib/clases';
import { useDespuesDe, useEsEscritorio } from '@/lib/use-despues-de';
import { inicial } from './foto-de-producto';

export function EncabezadoDeLaCarta({ nombre }: { nombre: string }) {
  const asentado = useDespuesDe(24);
  const sobreLaCarta = useDespuesDe(720);
  const escritorio = useEsEscritorio();
  const retirado = asentado && !escritorio;

  return (
    <header
      inert={retirado}
      aria-hidden={retirado || undefined}
      className={unirClases(
        'carta-encabezado fixed inset-x-0 top-0 z-30 h-16 px-3 pt-2.5 sm:px-5',
        'transition-[opacity,translate,background-color] duration-500 ease-suave',
        retirado && 'pointer-events-none -translate-y-full opacity-0',
        sobreLaCarta && 'md:bg-fondo/92 md:backdrop-blur-xl',
      )}
    >
      <div
        className={unirClases(
          'relative mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 overflow-hidden rounded-full border pr-1.5 pl-1.5',
          'transition-[background-color,border-color,box-shadow] duration-500 ease-suave',
          asentado
            ? 'cristal border-linea/70 shadow-flotante'
            : 'border-tinta/6 bg-superficie/45 backdrop-blur-md',
        )}
      >
        <span
          aria-hidden="true"
          className="hilo-avance absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-acento/70"
        />
        <a
          href="#inicio"
          className="group flex min-w-0 items-center gap-2.5 rounded-full pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-marca font-display text-lg italic text-sobre-marca transition-[rotate,scale] duration-500 ease-liquido group-hover:-rotate-10 group-hover:scale-105"
          >
            {inicial(nombre)}
          </span>
          <span className="truncate pt-0.5 font-display text-[1.08rem] leading-none text-tinta">
            {nombre}
          </span>
        </a>
        <BotonDeLaCuenta />
      </div>
    </header>
  );
}
