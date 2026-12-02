'use client';

import { useEffect } from 'react';
import { botonMarca, botonSimple } from '@/componentes/personal/estilos';
import { IconoCheck, IconoNota } from '@/componentes/ui/iconos';
import type { NotaDeVenta as Nota } from '@/lib/api-de-caja';
import { soles } from '@/lib/montos';
import { LogoDeMedio } from './logo-de-medio';
import { nombreDelMedio } from './medios-de-pago';

const fechaDeNota = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Lima',
});

export function NotaDeVenta({
  nota,
  negocio,
  cerrar,
  reimprimir,
}: {
  nota: Nota;
  negocio: string;
  cerrar: () => void;
  reimprimir: boolean;
}) {
  useEffect(() => {
    if (!reimprimir) return;
    const preparado = requestAnimationFrame(() => window.print());
    return () => cancelAnimationFrame(preparado);
  }, [reimprimir]);

  return (
    <div className="space-y-4">
      <p className="flex items-center justify-center gap-2 text-apoyo font-bold text-marca-texto">
        <IconoCheck className="size-5" />
        Cobro registrado
      </p>
      <article className="nota-de-caja mx-auto px-5 py-5 font-mono text-[13px] leading-snug">
        <header className="border-b border-dashed border-current/40 pb-3 text-center">
          <IconoNota className="mx-auto mb-2 size-6" />
          <p className="font-display text-2xl leading-tight">{negocio}</p>
          <p className="mt-2 font-bold">{nota.numeroDeNota}</p>
          <time dateTime={nota.creadoEn}>{fechaDeNota.format(new Date(nota.creadoEn))}</time>
          <p>
            {nota.mesa} · {nota.cajero}
          </p>
        </header>
        <div className="space-y-3 border-b border-dashed border-current/40 py-3">
          {nota.pedidos.map(({ id, numero, lineas }) => (
            <section key={id}>
              <p className="mb-1 text-[11px] font-bold">Pedido N.º {numero}</p>
              <ul className="space-y-1">
                {lineas.map((linea) => (
                  <li key={linea.indice} className="flex justify-between gap-2">
                    <span>
                      {linea.cantidad}× {linea.producto}
                    </span>
                    <span className="shrink-0 tabular-nums">{soles(linea.subtotalCentimos)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <dl className="space-y-1 py-3">
          <div className="mb-2 flex justify-between gap-2 font-bold">
            <dt>Total</dt>
            <dd>{soles(nota.totalCentimos)}</dd>
          </div>
          {nota.pagos.map(({ medio, montoCentimos, recibidoCentimos }) => (
            <div key={medio}>
              <div className="flex justify-between gap-2">
                <dt className="flex items-center gap-1.5">
                  <LogoDeMedio medio={medio} className="size-4" />
                  {nombreDelMedio(medio)}
                </dt>
                <dd>{soles(montoCentimos)}</dd>
              </div>
              {recibidoCentimos !== undefined && (
                <div className="flex justify-between gap-2">
                  <dt>Recibido</dt>
                  <dd>{soles(recibidoCentimos)}</dd>
                </div>
              )}
            </div>
          ))}
          {nota.pagos.some(({ medio }) => medio === 'efectivo') && (
            <div className="flex justify-between gap-2">
              <dt>Vuelto</dt>
              <dd>{soles(nota.vueltoCentimos)}</dd>
            </div>
          )}
        </dl>
        <p className="border-t border-dashed border-current/40 pt-3 text-center text-[11px]">
          {nota.leyenda}
        </p>
      </article>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={botonSimple} onClick={cerrar}>
          Listo
        </button>
        <button type="button" className={botonMarca} onClick={() => window.print()}>
          Imprimir
        </button>
      </div>
    </div>
  );
}
