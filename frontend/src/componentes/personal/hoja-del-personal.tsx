'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';
import { IconoCerrar } from '@/componentes/ui/iconos';
import { botonSimple } from './estilos';

export function HojaDelPersonal({
  titulo,
  alCerrar,
  children,
  clase = '',
}: {
  titulo: string;
  alCerrar: () => void;
  children: ReactNode;
  clase?: string;
}) {
  const id = useId();
  const hoja = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const elemento = hoja.current;
    if (elemento && !elemento.open) elemento.showModal();
    return () => {
      if (elemento?.open) elemento.close();
    };
  }, []);

  return (
    <dialog
      ref={hoja}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      className={`fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[2rem] bg-superficie text-tinta shadow-hoja backdrop:bg-noche/45 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-[2rem] sm:backdrop:backdrop-blur-sm ${clase}`}
    >
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-linea bg-superficie px-5 py-4 sm:px-7">
        <button
          type="button"
          aria-label="Cerrar"
          onClick={alCerrar}
          className={`${botonSimple} size-11 shrink-0 px-0`}
        >
          <IconoCerrar className="size-5" />
        </button>
        <h2 id={id} className="font-display text-3xl">
          {titulo}
        </h2>
      </header>
      <div className="px-5 py-6 sm:px-7">{children}</div>
    </dialog>
  );
}
