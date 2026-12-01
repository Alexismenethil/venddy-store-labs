'use client';

import { useEffect, useState } from 'react';
import { Precio } from '@/componentes/carta/precio';
import { EstadoDelPedido, ProgresoDelPedido } from '@/componentes/pedido/mis-pedidos';
import { IconoBolsa, IconoMesa, IconoRecibo } from '@/componentes/ui/iconos';
import { ErrorDeLaApi } from '@/lib/api';
import { consultarMisPedidos, type PedidoDelCliente } from '@/lib/api-de-clientes';
import { useCuenta } from './cuenta-del-cliente';

const ZONA = 'America/Lima';
const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA });
const HORA = new Intl.DateTimeFormat('es-PE', {
  timeZone: ZONA,
  hour: 'numeric',
  minute: '2-digit',
});
const FECHA = new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, day: 'numeric', month: 'short' });
const INTERVALO_MS = 25_000;
const EN_CURSO = new Set(['recibido', 'en_preparacion', 'listo']);

export function cuandoSePidio(iso: string, ahora = new Date()): string {
  const fecha = new Date(iso);
  const dia = DIA.format(fecha);
  const prefijo =
    dia === DIA.format(ahora)
      ? 'Hoy'
      : dia === DIA.format(new Date(ahora.getTime() - 86_400_000))
        ? 'Ayer'
        : FECHA.format(fecha).replace('.', '');
  return `${prefijo} · ${HORA.format(fecha)}`;
}

export function usePedidosDeLaCuenta() {
  const { subdominio, sesion, olvidar } = useCuenta();
  const [pedidos, setPedidos] = useState<PedidoDelCliente[] | null>(null);
  const [error, setError] = useState(false);
  const token = sesion?.token;

  useEffect(() => {
    if (!token) return;
    let vivo = true;
    async function leer() {
      try {
        const lista = await consultarMisPedidos(subdominio, token as string);
        if (!vivo) return;
        setPedidos(lista);
        setError(false);
      } catch (e) {
        if (!vivo) return;
        if (e instanceof ErrorDeLaApi && e.estado === 401) olvidar();
        else setError(true);
      }
    }
    void leer();
    const intervalo = window.setInterval(() => void leer(), INTERVALO_MS);
    return () => {
      vivo = false;
      window.clearInterval(intervalo);
    };
  }, [olvidar, subdominio, token]);

  return { pedidos, error };
}

export function PedidosDeLaCuenta() {
  const { pedidos, error } = usePedidosDeLaCuenta();

  if (pedidos === null)
    return error ? (
      <p role="alert" className="rounded-[1.1rem] bg-acento/12 px-4 py-3 text-apoyo text-tinta">
        No pudimos traer tus pedidos. Revisa la conexión.
      </p>
    ) : (
      <ul aria-hidden="true" className="space-y-2.5">
        {[0, 1].map((fila) => (
          <li key={fila} className="h-24 animate-pulse rounded-[1.2rem] bg-tinta/5" />
        ))}
      </ul>
    );

  if (pedidos.length === 0)
    return (
      <div className="flex items-center gap-4 rounded-[1.3rem] border border-dashed border-linea p-5">
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-marca/10 text-marca-texto"
        >
          <IconoRecibo className="size-5" />
        </span>
        <p className="text-apoyo text-tinta-suave">
          Todavía no hay pedidos en tu cuenta. El primero aparecerá aquí con su estado.
        </p>
      </div>
    );

  return (
    <ul aria-label="Tus pedidos" aria-live="polite" className="space-y-2.5">
      {pedidos.map((pedido) => (
        <li
          key={pedido.id}
          className="rounded-[1.25rem] bg-fondo p-4 shadow-suave ring-1 ring-linea"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-realce leading-tight text-tinta">
                Pedido N.º {pedido.numero}
              </p>
              <p className="mt-0.5 text-nota text-tinta-suave">
                <time dateTime={pedido.recibidoEn}>{cuandoSePidio(pedido.recibidoEn)}</time>
              </p>
            </div>
            <EstadoDelPedido estado={pedido.estado} />
          </div>
          <p className="mt-2.5 line-clamp-2 text-apoyo text-tinta">
            {pedido.lineas.map(({ cantidad, producto }) => `${cantidad} × ${producto}`).join(' · ')}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-nota font-semibold text-tinta-suave">
              {pedido.consumo === 'llevar' ? (
                <>
                  <IconoBolsa className="size-3.5" />
                  Para llevar
                </>
              ) : (
                <>
                  <IconoMesa className="size-3.5" />
                  {pedido.mesa}
                </>
              )}
            </span>
            <Precio
              centimos={pedido.totalCentimos}
              className="text-apoyo font-semibold text-tinta"
            />
          </div>
          {EN_CURSO.has(pedido.estado) && <ProgresoDelPedido estado={pedido.estado} />}
        </li>
      ))}
    </ul>
  );
}
