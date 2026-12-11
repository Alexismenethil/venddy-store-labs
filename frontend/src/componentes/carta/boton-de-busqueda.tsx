'use client';

import { usePedido } from '@/componentes/pedido/pedido-de-la-pestana';
import { IconoBuscar } from '@/componentes/ui/iconos';
import { unirClases } from '@/lib/clases';
import { useDespuesDe } from '@/lib/use-despues-de';

export function BotonDeBusqueda({ alBuscar }: { alBuscar: () => void }) {
  const { cantidad, pedidos } = usePedido();
  const visible = useDespuesDe(420);
  const conBarra = cantidad > 0 || pedidos.length > 0;

  return (
    <div
      inert={!visible}
      className={unirClases(
        'pointer-events-none fixed right-4 z-30 sm:right-6',
        'transition-[bottom,opacity,scale] duration-[420ms] ease-liquido',
        visible ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
        conBarra
          ? 'bottom-[max(6.25rem,calc(env(safe-area-inset-bottom)+6rem))]'
          : 'bottom-[max(1.25rem,env(safe-area-inset-bottom))]',
      )}
    >
      <button
        type="button"
        aria-label="Buscar en la carta"
        aria-haspopup="dialog"
        title="Buscar en la carta"
        onClick={alBuscar}
        className="pointer-events-auto grid size-14 place-items-center rounded-full bg-marca text-sobre-marca shadow-flotante transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
      >
        <IconoBuscar className="size-6" strokeWidth={2} />
      </button>
    </div>
  );
}
