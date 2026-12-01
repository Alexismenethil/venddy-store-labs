'use client';

import { useEffect, useState } from 'react';
import { Precio } from '@/componentes/carta/precio';
import { type ConfirmacionDePedido, consultarPedido, type PedidoDelComensal } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { guardar, leerGuardado } from './almacenamiento';

const VIGENCIA_MS = 12 * 60 * 60 * 1000;
const INTERVALO_MS = 25_000;

export type PedidoSeguido = Pick<
  ConfirmacionDePedido,
  'id' | 'numero' | 'estado' | 'seguimiento' | 'recibidoEn' | 'totalCentimos'
>;

const ETIQUETAS: Record<PedidoDelComensal['estado'], string> = {
  recibido: 'Recibido',
  en_preparacion: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
  anulado: 'Anulado',
};

const HORA = new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit' });

export function useMisPedidos(subdominio: string) {
  const clave = `venddy:mis-pedidos:${subdominio}`;
  const [pedidos, setPedidos] = useState<PedidoSeguido[]>([]);

  useEffect(() => {
    let activo = true;
    let consultando = false;
    async function actualizar() {
      if (consultando || document.visibilityState === 'hidden') return;
      const guardados = vigentes(clave);
      setPedidos(guardados);
      if (guardados.length === 0 || !navigator.onLine) return;

      consultando = true;
      const estados = await Promise.allSettled(
        guardados.map(({ id, seguimiento }) => consultarPedido(subdominio, id, seguimiento)),
      );
      consultando = false;
      if (!activo) return;

      const porId = new Map(
        estados.flatMap((resultado) =>
          resultado.status === 'fulfilled' ? [[resultado.value.id, resultado.value] as const] : [],
        ),
      );
      const actualizados = vigentes(clave).map((pedido) => {
        const estado = porId.get(pedido.id);
        return estado
          ? { ...pedido, estado: estado.estado, totalCentimos: estado.totalCentimos }
          : pedido;
      });
      guardar('localStorage', clave, actualizados);
      setPedidos(actualizados);
    }

    const refrescar = () => {
      void actualizar();
    };
    refrescar();
    const intervalo = window.setInterval(refrescar, INTERVALO_MS);
    window.addEventListener('online', refrescar);
    window.addEventListener('storage', refrescar);
    document.addEventListener('visibilitychange', refrescar);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
      window.removeEventListener('online', refrescar);
      window.removeEventListener('storage', refrescar);
      document.removeEventListener('visibilitychange', refrescar);
    };
  }, [clave, subdominio]);

  function seguir({
    id,
    numero,
    estado,
    recibidoEn,
    totalCentimos,
    seguimiento,
  }: ConfirmacionDePedido) {
    const datos = [
      { id, numero, estado, recibidoEn, totalCentimos, seguimiento },
      ...vigentes(clave).filter((pedido) => pedido.id !== id),
    ];
    guardar('localStorage', clave, datos);
    setPedidos(datos);
  }

  return { pedidos, seguir };
}

function vigentes(clave: string) {
  const limite = Date.now() - VIGENCIA_MS;
  return leerGuardado<PedidoSeguido[]>('localStorage', clave, []).filter(
    ({ recibidoEn }) => Date.parse(recibidoEn) > limite,
  );
}

const PASOS: PedidoDelComensal['estado'][] = ['recibido', 'en_preparacion', 'listo', 'entregado'];

export function MisPedidos({ pedidos }: { pedidos: PedidoSeguido[] }) {
  if (!pedidos.length) return null;

  return (
    <section aria-label="Mis pedidos" className="pt-1">
      <h3 className="rotulo mb-3 text-marca-texto">Mis pedidos</h3>
      <ul aria-live="polite" className="space-y-2.5">
        {pedidos.map(({ id, numero, estado, totalCentimos, recibidoEn }) => {
          const paso = PASOS.indexOf(estado);
          return (
            <li key={id} className="rounded-[1.2rem] bg-fondo p-4 shadow-suave ring-1 ring-linea">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-realce leading-tight text-tinta">
                    Pedido N.º {numero}
                  </p>
                  <p className="mt-0.5 text-nota text-tinta-suave">
                    <time dateTime={recibidoEn}>{HORA.format(new Date(recibidoEn))}</time> ·{' '}
                    <Precio centimos={totalCentimos} />
                  </p>
                </div>
                <p
                  className={unirClases(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-nota font-semibold',
                    estado === 'listo' ? 'bg-marca text-sobre-marca' : 'bg-tinta/6 text-tinta',
                  )}
                >
                  {estado === 'listo' && (
                    <span
                      aria-hidden="true"
                      className="latido size-1.5 rounded-full bg-sobre-marca"
                    />
                  )}
                  {ETIQUETAS[estado]}
                </p>
              </div>
              {paso >= 0 && (
                <div
                  role="progressbar"
                  aria-label="Preparación del pedido"
                  aria-valuemin={1}
                  aria-valuemax={PASOS.length}
                  aria-valuenow={paso + 1}
                  aria-valuetext={ETIQUETAS[estado]}
                  className="mt-3.5 grid grid-cols-4 gap-1.5"
                >
                  {PASOS.map((otro, indice) => (
                    <span
                      key={otro}
                      className={unirClases(
                        'h-1 rounded-full transition-colors duration-500',
                        indice <= paso ? 'bg-marca' : 'bg-linea',
                      )}
                    />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
