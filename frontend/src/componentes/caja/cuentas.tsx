'use client';

import { useEffect, useState } from 'react';
import { IconoCaja, IconoMesa, IconoSiguiente } from '@/componentes/ui/iconos';
import type { CuentaPorCobrar } from '@/lib/api-de-caja';
import { soles } from '@/lib/montos';

export function Cuentas({
  cuentas,
  seleccionada,
  elegir,
}: {
  cuentas: CuentaPorCobrar[];
  seleccionada: string | null;
  elegir: (id: string) => void;
}) {
  const [hora, setHora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setHora(Date.now()), 30_000);
    return () => clearInterval(reloj);
  }, []);

  return (
    <section
      aria-labelledby="cuentas-pendientes"
      className="caja-listado min-h-0 overflow-y-auto px-4 py-5 sm:px-7 lg:border-r lg:border-linea"
    >
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="cuentas-pendientes" className="font-display text-4xl leading-none">
          Cuentas
        </h2>
        <p className="rounded-full border border-linea bg-superficie px-3 py-1 text-apoyo font-bold tabular-nums">
          {cuentas.length} {cuentas.length === 1 ? 'mesa' : 'mesas'}
        </p>
      </div>
      {cuentas.length === 0 && (
        <div className="grid min-h-56 place-content-center justify-items-center rounded-[1.5rem] border border-dashed border-linea px-5 text-center">
          <IconoCaja className="mb-3 size-10 text-marca-texto" />
          <h3 className="font-display text-3xl">Caja en calma</h3>
          <p className="mt-2 text-apoyo text-tinta-suave">Las cuentas nuevas aparecerán aquí.</p>
        </div>
      )}
      <ul className="space-y-2.5">
        {cuentas.map((cuenta) => {
          const espera = Math.max(0, Math.floor((hora - Date.parse(cuenta.recibidoEn)) / 60_000));
          const { mesaId, mesa, totalCentimos, pedidos } = cuenta;
          return (
            <li key={mesaId}>
              <button
                type="button"
                aria-label={`Ver cuenta de ${mesa}`}
                aria-pressed={seleccionada === mesaId}
                onClick={() => elegir(mesaId)}
                className="grid min-h-20 w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[1.2rem] border border-linea bg-superficie p-3 text-left shadow-suave transition-colors hover:border-marca aria-pressed:border-marca aria-pressed:bg-superficie aria-pressed:ring-1 aria-pressed:ring-marca"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-fondo text-marca-texto">
                  <IconoMesa className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-xl leading-tight">{mesa}</span>
                  <span className="block text-nota text-tinta-suave">
                    {pedidos.length} {pedidos.length === 1 ? 'pedido' : 'pedidos'} · {espera} min
                  </span>
                </span>
                <span className="flex items-center gap-1.5 whitespace-nowrap text-apoyo font-bold tabular-nums text-marca-texto">
                  {soles(totalCentimos)}
                  <IconoSiguiente className="size-4" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
