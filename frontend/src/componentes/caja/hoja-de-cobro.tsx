'use client';

import { useRef, useState } from 'react';
import { botonMarca, botonSimple } from '@/componentes/personal/estilos';
import { IconoCheck } from '@/componentes/ui/iconos';
import type { CuentaPorCobrar, MedioDePago, SolicitudDeCobro } from '@/lib/api-de-caja';
import { centimosDesdeSoles, soles, textoDeSoles } from '@/lib/montos';
import { LogoDeMedio } from './logo-de-medio';
import { MEDIOS, nombreDelMedio } from './medios-de-pago';
import { CampoDeMonto } from './turno-de-caja';

interface Props {
  cuenta: CuentaPorCobrar;
  ocupado: boolean;
  problema: string;
  cobrar: (solicitud: SolicitudDeCobro, clave: string) => void;
}

export function HojaDeCobro({ cuenta, ocupado, problema, cobrar }: Props) {
  const [ids, setIds] = useState(() => new Set(cuenta.pedidos.map(({ id }) => id)));
  const [modo, setModo] = useState<'unico' | 'mixto'>('unico');
  const [medio, setMedio] = useState<MedioDePago>('efectivo');
  const [recibido, setRecibido] = useState('');
  const [aportes, setAportes] = useState<Partial<Record<MedioDePago, string>>>({});
  const [reintento, setReintento] = useState(false);
  const intento = useRef<{ contenido: string; clave: string } | null>(null);
  const elegidos = cuenta.pedidos.filter(({ id }) => ids.has(id));
  const total = elegidos.reduce((suma, { totalCentimos }) => suma + totalCentimos, 0);
  const montos = MEDIOS.map(({ id }) => ({
    medio: id,
    montoCentimos: centimosDesdeSoles(aportes[id] ?? '') ?? 0,
  }));
  const suma = montos.reduce((acumulado, { montoCentimos }) => acumulado + montoCentimos, 0);
  const efectivo =
    modo === 'unico'
      ? medio === 'efectivo'
        ? total
        : 0
      : (montos.find((p) => p.medio === 'efectivo')?.montoCentimos ?? 0);
  const efectivoRecibido = recibido.trim()
    ? centimosDesdeSoles(recibido)
    : modo === 'mixto'
      ? efectivo
      : null;
  const vuelto = Math.max(0, (efectivoRecibido ?? 0) - efectivo);
  const invalido = Object.values(aportes).some(
    (texto) => texto.trim() && centimosDesdeSoles(texto) === null,
  );
  const cubierto = efectivo === 0 || (efectivoRecibido !== null && efectivoRecibido >= efectivo);
  const valido =
    elegidos.length > 0 &&
    (total === 0 || (cubierto && (modo === 'unico' || (suma === total && !invalido))));

  function cambiarModo(nuevo: typeof modo) {
    setModo(nuevo);
    setRecibido('');
    setReintento(false);
  }
  function elegir(id: MedioDePago) {
    setMedio(id);
    setRecibido('');
    setReintento(false);
    if (modo === 'mixto') setAportes((actual) => ({ ...actual, [id]: actual[id] ?? '' }));
  }
  function completar() {
    const previo = montos.find(({ medio: forma }) => forma === medio)?.montoCentimos ?? 0;
    setAportes((actual) => ({
      ...actual,
      [medio]: textoDeSoles(Math.max(0, previo + total - suma)),
    }));
    setReintento(false);
  }

  function confirmar() {
    if (!valido || ocupado) return;
    const distribucion = modo === 'unico' ? [{ medio, montoCentimos: total }] : montos;
    const pagos = (
      total === 0 ? [] : distribucion.filter(({ montoCentimos }) => montoCentimos > 0)
    ).map((pago) => ({
      ...pago,
      ...(pago.medio === 'efectivo' && efectivoRecibido !== null
        ? { recibidoCentimos: efectivoRecibido }
        : {}),
    }));
    const solicitud = { pedidoIds: elegidos.map(({ id }) => id), totalCentimos: total, pagos };
    const contenido = JSON.stringify(solicitud);
    if (intento.current?.contenido !== contenido)
      intento.current = { contenido, clave: crypto.randomUUID() };
    setReintento(true);
    cobrar(solicitud, intento.current.clave);
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        confirmar();
      }}
    >
      <div className="rounded-[1.35rem] border border-linea bg-fondo px-4 py-4 sm:px-6">
        <p className="rotulo text-tinta-suave">Total a cobrar</p>
        <p className="my-1 font-display text-5xl leading-none tabular-nums text-marca-texto">
          {soles(total)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {cuenta.pedidos.map(({ id, numero, totalCentimos }) => (
            <label
              key={id}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-linea bg-superficie px-3 text-apoyo font-semibold"
            >
              <input
                type="checkbox"
                className="size-4 accent-marca"
                checked={ids.has(id)}
                onChange={(e) => {
                  setIds((anterior) => {
                    const nuevo = new Set(anterior);
                    if (e.target.checked) nuevo.add(id);
                    else nuevo.delete(id);
                    return nuevo;
                  });
                  setReintento(false);
                }}
              />
              N.º {numero} · {soles(totalCentimos)}
            </label>
          ))}
        </div>
      </div>
      {total > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button
              className={modo === 'unico' ? botonMarca : botonSimple}
              aria-pressed={modo === 'unico'}
              type="button"
              onClick={() => cambiarModo('unico')}
            >
              Un medio
            </button>
            <button
              className={modo === 'mixto' ? botonMarca : botonSimple}
              aria-pressed={modo === 'mixto'}
              type="button"
              onClick={() => cambiarModo('mixto')}
            >
              Mixto
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {MEDIOS.map(({ id, nombre }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === medio}
                onClick={() => elegir(id)}
                className="group relative grid min-h-20 place-content-center justify-items-center gap-1.5 rounded-2xl border border-linea bg-superficie px-1 py-2.5 text-nota font-bold text-tinta-suave shadow-suave transition-[border-color,box-shadow,color,translate] duration-200 hover:-translate-y-0.5 hover:border-marca/40 aria-pressed:border-marca aria-pressed:text-tinta aria-pressed:shadow-media aria-pressed:ring-2 aria-pressed:ring-marca/20"
              >
                <LogoDeMedio
                  medio={id}
                  className="size-9 transition-transform duration-200 group-hover:scale-105"
                />
                {nombre}
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 hidden size-4.5 place-items-center rounded-full bg-marca text-sobre-marca group-aria-pressed:grid"
                >
                  <IconoCheck className="size-3" strokeWidth={3} />
                </span>
              </button>
            ))}
          </div>
          {modo === 'mixto' && (
            <div className="space-y-3 rounded-2xl border border-linea px-4 py-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {MEDIOS.filter(({ id }) => id === medio || aportes[id] !== undefined).map(
                  ({ id }) => (
                    <CampoDeMonto
                      key={id}
                      etiqueta={`Monto ${nombreDelMedio(id)}`}
                      valor={aportes[id] ?? ''}
                      cambiar={(texto) => {
                        setAportes((actual) => ({ ...actual, [id]: texto }));
                        setReintento(false);
                      }}
                    />
                  ),
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-apoyo font-bold text-marca-texto" role="status">
                  {suma === total
                    ? 'Pagos completos'
                    : `${suma > total ? 'Sobra' : 'Falta'} ${soles(Math.abs(total - suma))}`}
                </p>
                <button
                  type="button"
                  className={botonSimple}
                  onClick={completar}
                  disabled={suma === total}
                >
                  Completar saldo
                </button>
              </div>
            </div>
          )}
          {efectivo > 0 && (
            <div className="space-y-3">
              <CampoDeMonto
                etiqueta="Efectivo recibido"
                ayuda={modo === 'mixto' ? textoDeSoles(efectivo) : undefined}
                valor={recibido}
                cambiar={(nuevo) => {
                  setRecibido(nuevo);
                  setReintento(false);
                }}
              />
              {modo === 'unico' && (
                <div className="flex flex-wrap gap-2">
                  {[
                    { texto: 'Exacto', valor: efectivo },
                    { texto: 'S/ 50', valor: 5000 },
                    { texto: 'S/ 100', valor: 10000 },
                  ].map(({ texto, valor }) => (
                    <button
                      key={texto}
                      type="button"
                      className={botonSimple}
                      disabled={valor < efectivo}
                      onClick={() => {
                        setRecibido(textoDeSoles(valor));
                        setReintento(false);
                      }}
                    >
                      {texto}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 rounded-xl bg-fondo px-4 py-2 tabular-nums">
                <p className="text-apoyo font-bold">
                  {cubierto ? 'Vuelto' : 'Efectivo insuficiente'}
                </p>
                <p className="font-display text-tema font-bold text-marca-texto">{soles(vuelto)}</p>
              </div>
            </div>
          )}
        </>
      )}
      {problema && (
        <p className="rounded-xl border border-linea p-3 text-apoyo" role="alert">
          {problema}
        </p>
      )}
      <div className="sticky bottom-0 z-10 rounded-2xl border border-linea bg-superficie p-2 shadow-media">
        <button
          className={`${botonMarca} flex w-full justify-between rounded-xl px-4`}
          type="submit"
          disabled={!valido || ocupado}
        >
          {ocupado ? 'Cobrando…' : problema && reintento ? 'Reintentar cobro' : 'Confirmar cobro'}
          <span className="tabular-nums" aria-hidden="true">
            {soles(total)}
          </span>
        </button>
      </div>
    </form>
  );
}
