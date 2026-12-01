import type { ReactNode } from 'react';
import { inicial } from './foto-de-producto';

export function CabeceraDeCarta({
  nombre,
  accion,
  children,
}: {
  nombre: string;
  accion?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="resplandor relative px-margen pt-12 pb-9 text-center sm:pt-20 sm:pb-12">
      {accion && (
        <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 sm:top-6 sm:right-6">
          {accion}
        </div>
      )}
      <span
        aria-hidden="true"
        className="mx-auto grid size-16 place-items-center rounded-full bg-marca font-display text-[2rem] italic text-sobre-marca shadow-media ring-4 ring-superficie sm:size-20 sm:text-[2.5rem]"
      >
        {inicial(nombre)}
      </span>
      <p className="rotulo mt-6 text-marca-texto">La carta de la casa</p>
      <h1 className="mx-auto mt-3 max-w-3xl font-display text-[2.75rem] leading-[1.02] text-tinta sm:text-7xl">
        {nombre}
      </h1>
      <span aria-hidden="true" className="filete mx-auto mt-7 max-w-56" />
      <div className="mx-auto mt-6 flex max-w-sm justify-center empty:hidden">{children}</div>
    </header>
  );
}
