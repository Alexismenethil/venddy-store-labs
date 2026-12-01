'use client';

import type { ReactNode } from 'react';
import type { Seccion } from '@/componentes/personal/navegacion-del-panel';
import { fechaDeHoy, moverDias } from '@/componentes/reportes/fechas';
import { comprobantes } from '@/componentes/reportes/formato';
import { GraficoDeVentas, serieDelReporte } from '@/componentes/reportes/grafico-de-ventas';
import { Variacion } from '@/componentes/reportes/piezas';
import { IconoCheck, IconoSiguiente } from '@/componentes/ui/iconos';
import { consultarTablero } from '@/lib/api';
import { consultarTurno } from '@/lib/api-de-caja';
import { consultarExistencias } from '@/lib/api-de-inventario';
import { consultarReporte } from '@/lib/api-de-reportes';
import { unirClases } from '@/lib/clases';
import { soles } from '@/lib/montos';
import '@/componentes/reportes/reportes.css';
import { type Lectura, useLectura } from './use-lectura';

const ZONA = 'America/Lima';
const HORA = new Intl.DateTimeFormat('es-PE', {
  timeZone: ZONA,
  hour: 'numeric',
  hourCycle: 'h23',
});
const RELOJ = new Intl.DateTimeFormat('es-PE', {
  timeZone: ZONA,
  hour: 'numeric',
  minute: '2-digit',
});
const DIA = new Intl.DateTimeFormat('es-PE', {
  timeZone: ZONA,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
export const STOCK_BAJO = 5;
const EN_CURSO = ['recibido', 'en_preparacion', 'listo'] as const;
const ETIQUETAS = { recibido: 'Recibidos', en_preparacion: 'En preparación', listo: 'Listos' };

const leerHoy = (s: string, t: string) =>
  consultarReporte(s, t, { desde: fechaDeHoy(), hasta: fechaDeHoy() });
const leerTendencia = (s: string, t: string) =>
  consultarReporte(s, t, { desde: moverDias(fechaDeHoy(), -13), hasta: fechaDeHoy() });

export function saludo(ahora = new Date()): string {
  const hora = Number(HORA.format(ahora));
  return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export function InicioDelNegocio({
  nombre,
  persona,
  ir,
}: {
  nombre: string;
  persona: string;
  ir: (seccion: Seccion) => void;
}) {
  const hoy = useLectura(leerHoy);
  const tendencia = useLectura(leerTendencia);
  const tablero = useLectura(consultarTablero);
  const turno = useLectura(consultarTurno);
  const existencias = useLectura(consultarExistencias);

  return (
    <section aria-labelledby="titulo-inicio" className="space-y-6">
      <header>
        <p className="rotulo text-marca-texto">Hoy · {DIA.format(new Date()).replace(',', '')}</p>
        <h2 id="titulo-inicio" className="mt-1 font-display text-4xl tracking-tight sm:text-5xl">
          {saludo()}, {persona}
        </h2>
        <p className="mt-2 text-lectura text-tinta-suave">Así va {nombre} hoy.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Bloque
          titulo="Ventas de hoy"
          lectura={hoy}
          accion="Ver reportes"
          alAccion={() => ir('reportes')}
        >
          {hoy.datos &&
            (hoy.datos.resumen.ventasCentimos > 0 ? (
              <>
                <p className="font-display text-[3rem] leading-none lining-nums tabular-nums text-tinta sm:text-[3.5rem]">
                  {soles(hoy.datos.resumen.ventasCentimos)}
                </p>
                <Variacion
                  className="mt-3"
                  valor={hoy.datos.referencia.variaciones.ventas}
                  detalle={
                    hoy.datos.referencia.ventasCentimos > 0
                      ? `vs. ${soles(hoy.datos.referencia.ventasCentimos)} hace una semana`
                      : 'Sin ventas hace una semana para comparar'
                  }
                />
                <p className="mt-4 text-apoyo text-tinta-suave">
                  {comprobantes(hoy.datos.resumen.comprobantes)} · ticket promedio{' '}
                  {soles(hoy.datos.resumen.ticketPromedioCentimos)}
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-[2rem] leading-tight text-tinta">
                  Todavía no hay ventas hoy
                </p>
                <p className="mt-2 text-apoyo text-tinta-suave">
                  {hoy.datos.referencia.ventasCentimos > 0
                    ? `El mismo día de la semana pasada se vendieron ${soles(hoy.datos.referencia.ventasCentimos)}.`
                    : 'Las ventas aparecerán aquí con el primer cobro.'}
                </p>
              </>
            ))}
        </Bloque>

        <Bloque
          titulo="Pedidos en curso"
          lectura={tablero}
          accion="Abrir cocina"
          alAccion={() => ir('cocina')}
        >
          {tablero.datos && <PedidosEnCurso comandas={tablero.datos.comandas} />}
        </Bloque>

        <Bloque
          titulo="Últimos 14 días"
          lectura={tendencia}
          className="lg:col-span-2"
          detalle={tendencia.datos ? soles(tendencia.datos.resumen.ventasCentimos) : undefined}
        >
          {tendencia.datos &&
            (tendencia.datos.resumen.ventasCentimos > 0 ? (
              <GraficoDeVentas {...serieDelReporte(tendencia.datos)} />
            ) : (
              <p className="py-6 text-center text-apoyo text-tinta-suave">
                Sin ventas en los últimos 14 días. La tendencia aparecerá con los primeros cobros.
              </p>
            ))}
        </Bloque>

        <Bloque titulo="Caja" lectura={turno} accion="Abrir caja" alAccion={() => ir('caja')}>
          {turno.datos !== undefined &&
            (turno.datos ? (
              <>
                <p className="flex items-center gap-2 font-display text-[1.75rem] leading-tight text-tinta">
                  <span aria-hidden="true" className="latido size-2.5 rounded-full bg-acento" />
                  Abierta desde las {RELOJ.format(new Date(turno.datos.abiertoEn))}
                </p>
                <p className="mt-3 text-apoyo text-tinta-suave">
                  {turno.datos.cobros} {turno.datos.cobros === 1 ? 'cobro' : 'cobros'} ·{' '}
                  {soles(turno.datos.totalCobradoCentimos)} cobrados · efectivo esperado{' '}
                  {soles(turno.datos.efectivoEsperadoCentimos)}
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-[1.75rem] leading-tight text-tinta">
                  La caja está cerrada
                </p>
                <p className="mt-2 text-apoyo text-tinta-suave">
                  Ábrela con el fondo inicial para empezar a cobrar.
                </p>
              </>
            ))}
        </Bloque>

        <Bloque
          titulo="Stock bajo"
          lectura={existencias}
          accion="Ver stock"
          alAccion={() => ir('stock')}
        >
          {existencias.datos && <StockBajo existencias={existencias.datos} />}
        </Bloque>
      </div>
    </section>
  );
}

function Bloque<T>({
  titulo,
  lectura,
  accion,
  alAccion,
  detalle,
  className,
  children,
}: {
  titulo: string;
  lectura: Lectura<T>;
  accion?: string;
  alAccion?: () => void;
  detalle?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      aria-label={titulo}
      aria-busy={lectura.datos === undefined && !lectura.error}
      className={unirClases(
        'flex flex-col rounded-[1.75rem] bg-superficie p-5 shadow-suave ring-1 ring-linea sm:p-6',
        className,
      )}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h3 className="rotulo text-marca-texto">
          {titulo}
          {detalle && <span className="ml-2 tracking-normal text-tinta-suave">· {detalle}</span>}
        </h3>
        {accion && alAccion && (
          <button
            type="button"
            onClick={alAccion}
            className="group inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-nota font-semibold text-tinta-suave transition-colors hover:bg-tinta/5 hover:text-tinta focus-visible:outline-2 focus-visible:outline-acento"
          >
            {accion}
            <IconoSiguiente className="size-3.5 transition-transform duration-300 ease-liquido group-hover:translate-x-0.5" />
          </button>
        )}
      </header>
      {lectura.error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-apoyo">
          <span className="text-tinta-suave">{lectura.error}</span>
          <button
            type="button"
            onClick={lectura.reintentar}
            className="min-h-11 px-2 font-bold text-marca-texto underline"
          >
            Reintentar
          </button>
        </div>
      ) : lectura.datos === undefined ? (
        <span aria-hidden="true" className="block h-24 animate-pulse rounded-2xl bg-tinta/5" />
      ) : (
        children
      )}
    </article>
  );
}

function PedidosEnCurso({ comandas }: { comandas: { pedidoId: string; estadoPedido: string }[] }) {
  const pedidos = new Map(comandas.map(({ pedidoId, estadoPedido }) => [pedidoId, estadoPedido]));
  const cuenta = EN_CURSO.map((estado) => ({
    estado,
    cantidad: [...pedidos.values()].filter((actual) => actual === estado).length,
  }));
  if (cuenta.every(({ cantidad }) => cantidad === 0))
    return (
      <p className="flex items-center gap-2.5 text-apoyo text-tinta-suave">
        <span className="grid size-8 place-items-center rounded-full bg-marca/10 text-marca-texto">
          <IconoCheck className="size-4" />
        </span>
        Nada en cola por ahora.
      </p>
    );
  return (
    <dl className="grid grid-cols-3 gap-2">
      {cuenta.map(({ estado, cantidad }) => (
        <div
          key={estado}
          className={unirClases(
            'rounded-[1.2rem] px-3 py-3.5',
            estado === 'listo' && cantidad > 0 ? 'bg-marca text-sobre-marca' : 'bg-fondo',
          )}
        >
          <dd className="font-display text-[2.25rem] leading-none lining-nums tabular-nums">
            {cantidad}
          </dd>
          <dt className="mt-1.5 text-nota font-semibold opacity-80">{ETIQUETAS[estado]}</dt>
        </div>
      ))}
    </dl>
  );
}

function StockBajo({
  existencias,
}: {
  existencias: { id: string; nombre: string; cantidad: number }[];
}) {
  const bajas = existencias
    .filter(({ cantidad }) => cantidad <= STOCK_BAJO)
    .sort((a, b) => a.cantidad - b.cantidad)
    .slice(0, 5);
  if (bajas.length === 0)
    return (
      <p className="flex items-center gap-2.5 text-apoyo text-tinta-suave">
        <span className="grid size-8 place-items-center rounded-full bg-marca/10 text-marca-texto">
          <IconoCheck className="size-4" />
        </span>
        Todo lo controlado tiene stock.
      </p>
    );
  return (
    <ul className="divide-y divide-linea">
      {bajas.map(({ id, nombre, cantidad }) => (
        <li
          key={id}
          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
        >
          <span className="truncate text-apoyo font-semibold text-tinta">{nombre}</span>
          <span
            className={unirClases(
              'shrink-0 rounded-full px-2.5 py-0.5 text-nota font-bold tabular-nums',
              cantidad === 0 ? 'reporte-faltante' : 'reporte-baja',
            )}
          >
            {cantidad === 0 ? 'Agotado' : `${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
