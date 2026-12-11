'use client';

import { type ReactNode, useRef } from 'react';
import { IconoCerrar, IconoChispa } from '@/componentes/ui/iconos';
import { IngresoAlNegocio } from './ingreso-al-negocio';

export function BotonDeIngreso({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);

  function abrir() {
    dialogo.current?.showModal();
    dialogo.current?.querySelector('input')?.focus();
  }

  return (
    <>
      <button type="button" onClick={abrir} className={className}>
        {children}
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby="titulo-ingreso"
        className="portada-dialogo m-auto w-[min(92vw,28rem)] rounded-[1.75rem] bg-fondo p-0 text-tinta shadow-[0_40px_90px_-30px_rgb(15_23_42/0.55)] backdrop:bg-[#0b1326]/45 backdrop:backdrop-blur-sm"
        onClick={(evento) => {
          if (evento.target === dialogo.current) dialogo.current?.close();
        }}
        onKeyDown={(evento) => {
          if (evento.key === 'Escape') dialogo.current?.close();
        }}
      >
        <div className="relative px-7 pt-8 pb-7">
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => dialogo.current?.close()}
            className="absolute top-4 right-4 grid size-9 place-items-center rounded-full text-tinta/60 transition-colors hover:bg-tinta/6 hover:text-tinta"
          >
            <IconoCerrar className="size-4" />
          </button>
          <h2 id="titulo-ingreso" className="font-display text-[1.9rem] leading-tight">
            Tu negocio en Venddy
          </h2>
          <p className="mt-1.5 text-[0.95rem] text-tinta/60">
            Escribe el subdominio de tu local para abrir su panel.
          </p>
          <div className="mt-6">
            <IngresoAlNegocio />
          </div>
          <p className="mt-7 border-t border-tinta/10 pt-5 text-[0.92rem] text-tinta/60">
            ¿Aún no tienes uno?{' '}
            <a
              href="/crear"
              className="inline-flex items-center gap-1 font-semibold text-marca-texto underline-offset-4 hover:underline"
            >
              <IconoChispa className="size-4" />
              Crea tu negocio con IA
            </a>
          </p>
        </div>
      </dialog>
    </>
  );
}
