'use client';

import type { ComponentType, ReactNode, SVGProps } from 'react';
import type { Seccion } from '@/componentes/personal/navegacion-del-panel';
import { Curva } from '@/componentes/reportes/curva';
import { fechaDeHoy, inicialDelDia, moverDias, nombreDelDia } from '@/componentes/reportes/fechas';
import { comprobantes } from '@/componentes/reportes/formato';
import { GraficoDeArea } from '@/componentes/reportes/grafico-de-area';
import { GraficoDeVentas, serieDeHoras } from '@/componentes/reportes/grafico-de-ventas';
import { LecturaConIa } from '@/componentes/reportes/lectura-con-ia';
import { MediosDePago } from '@/componentes/reportes/medios-de-pago';
import { Variacion } from '@/componentes/reportes/piezas';
import { ProductosVendidos } from '@/componentes/reportes/productos-vendidos';
import {
  IconoCaja,
  IconoCheck,
  IconoGrafico,
  IconoMoneda,
  IconoRecibo,
  IconoSiguiente,
  IconoUsuario,
} from '@/componentes/ui/iconos';
import { consultarTablero } from '@/lib/api';
import { consultarTurno } from '@/lib/api-de-caja';
import { listarClientes } from '@/lib/api-de-clientes';
import { consultarExistencias } from '@/lib/api-de-inventario';
import { consultarReporte, type ReporteDeVentas } from '@/lib/api-de-reportes';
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
const leerClientes = (s: string, t: string) => listarClientes(s, t, { tamano: 1 });

export function saludo(ahora = new Date()): string {
  const hora = Number(HORA.format(ahora));
  return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
}

const diasDelReporte = (reporte: ReporteDeVentas) =>
  reporte.porDia.map((dia) => ({
    clave: dia.fecha,
    eje: reporte.porDia.length <= 7 ? inicialDelDia(dia.fecha) : String(Number(dia.fecha.slice(8))),
    titulo: nombreDelDia(dia.fecha),
    valor: dia.ventasCentimos,
    detalle: comprobantes(dia.comprobantes),
  }));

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
  const clientes = useLectura(leerClientes);
  const dias = tendencia.datos?.porDia ?? [];
  const conVentas = (tendencia.datos?.resumen.ventasCentimos ?? 0) > 0;

  return (
    <section aria-labelledby="titulo-inicio" className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="rotulo text-marca-texto">Hoy · {DIA.format(new Date()).replace(',', '')}</p>
          <h2 id="titulo-inicio" className="mt-1 font-display text-4xl tracking-tight sm:text-5xl">
            {saludo()}, {persona}
          </h2>
          <p className="mt-2 text-lectura text-tinta-suave">Así va {nombre} hoy.</p>
        </div>
        <button
          type="button"
          onClick={() => ir('reportes')}
          className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-marca px-5 text-apoyo font-semibold text-sobre-marca shadow-media transition-transform duration-300 ease-liquido hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          <IconoGrafico className="size-4" />
          Ver reportes
          <IconoSiguiente className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Indicador
          etiqueta="Ventas de hoy"
          Icono={IconoMoneda}
          lectura={hoy}
          serie={dias.map((d) => d.ventasCentimos)}
          contenido={(reporte) =>
            reporte.resumen.ventasCentimos > 0 ? (
              <>
                <Cifra>{soles(reporte.resumen.ventasCentimos)}</Cifra>
                <Variacion
                  className="mt-2"
                  valor={reporte.referencia.variaciones.ventas}
                  detalle={
                    reporte.referencia.ventasCentimos > 0
                      ? `vs. ${soles(reporte.referencia.ventasCentimos)} hace una semana`
                      : 'Sin ventas hace una semana para comparar'
                  }
                />
              </>
            ) : (
              <>
                <p className="font-display text-[1.35rem] leading-tight text-tinta">
                  Todavía no hay ventas hoy
                </p>
                <p className="mt-1.5 text-nota text-tinta-suave">
                  {reporte.referencia.ventasCentimos > 0
                    ? `El mismo día de la semana pasada se vendieron ${soles(reporte.referencia.ventasCentimos)}.`
                    : 'Las ventas aparecerán aquí con el primer cobro.'}
                </p>
              </>
            )
          }
        />
        <Indicador
          etiqueta="Pedidos de hoy"
          Icono={IconoRecibo}
          lectura={hoy}
          serie={dias.map((d) => d.comprobantes)}
          contenido={(reporte) => (
            <>
              <Cifra>{reporte.resumen.comprobantes}</Cifra>
              <Variacion
                className="mt-2"
                valor={reporte.referencia.variaciones.comprobantes}
                detalle={`vs. ${reporte.referencia.comprobantes} hace una semana`}
              />
            </>
          )}
        />
        <Indicador
          etiqueta="Ticket promedio"
          Icono={IconoCaja}
          lectura={hoy}
          serie={dias.map((d) => (d.comprobantes ? d.ventasCentimos / d.comprobantes : 0))}
          contenido={(reporte) => (
            <>
              <Cifra>{soles(reporte.resumen.ticketPromedioCentimos)}</Cifra>
              <Variacion
                className="mt-2"
                valor={reporte.referencia.variaciones.ticketPromedio}
                detalle={`vs. ${soles(reporte.referencia.ticketPromedioCentimos)}`}
              />
            </>
          )}
        />
        <Indicador
          etiqueta="Clientes"
          Icono={IconoUsuario}
          lectura={clientes}
          accion={() => ir('clientes')}
          contenido={({ resumen }) => (
            <>
              <Cifra>{resumen.total}</Cifra>
              <p className="mt-2 text-nota text-tinta-suave">
                <strong className="font-semibold text-tinta">+{resumen.nuevos}</strong> nuevos en 30
                días · {resumen.frecuentes} frecuentes
              </p>
            </>
          )}
        />
      </div>

      {tendencia.datos && (
        <LecturaConIa
          key={`lectura:${tendencia.datos.desde}:${tendencia.datos.hasta}`}
          periodo={{ desde: tendencia.datos.desde, hasta: tendencia.datos.hasta }}
          etiqueta="Leer mis últimos 14 días"
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Bloque
          titulo="Últimos 14 días"
          lectura={tendencia}
          detalle={tendencia.datos ? soles(tendencia.datos.resumen.ventasCentimos) : undefined}
          accion="Ver reportes"
          alAccion={() => ir('reportes')}
        >
          {tendencia.datos &&
            (conVentas ? (
              <GraficoDeArea titulo="Ventas por día" puntos={diasDelReporte(tendencia.datos)} />
            ) : (
              <p className="py-6 text-center text-apoyo text-tinta-suave">
                Sin ventas en los últimos 14 días. La tendencia aparecerá con los primeros cobros.
              </p>
            ))}
        </Bloque>
        <div className="grid content-start gap-4">
          <Bloque
            titulo="Pedidos en curso"
            lectura={tablero}
            accion="Abrir cocina"
            alAccion={() => ir('cocina')}
          >
            {tablero.datos && <PedidosEnCurso comandas={tablero.datos.comandas} />}
          </Bloque>
          <Bloque titulo="Caja" lectura={turno} accion="Abrir caja" alAccion={() => ir('caja')}>
            {turno.datos !== undefined &&
              (turno.datos ? (
                <>
                  <p className="flex items-center gap-2 font-display text-[1.5rem] leading-tight text-tinta">
                    <span aria-hidden="true" className="latido size-2.5 rounded-full bg-acento" />
                    Abierta desde las {RELOJ.format(new Date(turno.datos.abiertoEn))}
                  </p>
                  <p className="mt-2 text-apoyo text-tinta-suave">
                    {turno.datos.cobros} {turno.datos.cobros === 1 ? 'cobro' : 'cobros'} ·{' '}
                    {soles(turno.datos.totalCobradoCentimos)} cobrados · efectivo esperado{' '}
                    {soles(turno.datos.efectivoEsperadoCentimos)}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-[1.5rem] leading-tight text-tinta">
                    La caja está cerrada
                  </p>
                  <p className="mt-2 text-apoyo text-tinta-suave">
                    Ábrela con el fondo inicial para empezar a cobrar.
                  </p>
                </>
              ))}
          </Bloque>
        </div>
      </div>

      {tendencia.datos && conVentas && (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          <Bloque titulo="Horas pico" lectura={tendencia} detalle="14 días">
            <GraficoDeVentas {...serieDeHoras(tendencia.datos)} />
          </Bloque>
          <MediosDePago medios={tendencia.datos.mediosDePago} />
          <div className="lg:col-span-2 2xl:col-span-1">
            <ProductosVendidos
              productos={tendencia.datos.productos}
              limite={5}
              titulo="Lo más pedido · 14 días"
            />
          </div>
        </div>
      )}

      <Bloque
        titulo="Stock bajo"
        lectura={existencias}
        accion="Ver stock"
        alAccion={() => ir('stock')}
      >
        {existencias.datos && <StockBajo existencias={existencias.datos} />}
      </Bloque>
    </section>
  );
}

function Cifra({ children }: { children: ReactNode }) {
  return (
    <p className="font-display text-[1.75rem] leading-none lining-nums tabular-nums text-tinta sm:text-[2.25rem]">
      {children}
    </p>
  );
}

function Indicador<T>({
  etiqueta,
  Icono,
  lectura,
  serie,
  accion,
  contenido,
}: {
  etiqueta: string;
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
  lectura: Lectura<T>;
  serie?: number[];
  accion?: () => void;
  contenido: (datos: T) => ReactNode;
}) {
  return (
    <article
      aria-label={etiqueta}
      aria-busy={lectura.datos === undefined && !lectura.error}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] bg-superficie p-4 shadow-suave ring-1 ring-linea sm:p-5"
    >
      <header className="mb-3 flex items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-marca/10 text-marca-texto">
          <Icono className="size-[1.1rem]" />
        </span>
        <h3 className="min-w-0 flex-1 truncate text-nota font-semibold text-tinta-suave">
          {etiqueta}
        </h3>
        {accion && (
          <button
            type="button"
            aria-label={`Abrir ${etiqueta.toLowerCase()}`}
            onClick={accion}
            className="grid size-8 place-items-center rounded-full text-tinta-suave transition-colors hover:bg-tinta/5 hover:text-tinta focus-visible:outline-2 focus-visible:outline-acento"
          >
            <IconoSiguiente className="size-3.5" />
          </button>
        )}
      </header>
      {lectura.error ? (
        <div role="alert" className="text-nota text-tinta-suave">
          {lectura.error}{' '}
          <button
            type="button"
            onClick={lectura.reintentar}
            className="font-bold text-marca-texto underline"
          >
            Reintentar
          </button>
        </div>
      ) : lectura.datos === undefined ? (
        <span aria-hidden="true" className="block h-16 animate-pulse rounded-2xl bg-tinta/5" />
      ) : (
        <div className="min-w-0">{contenido(lectura.datos)}</div>
      )}
      {serie?.some((valor) => valor > 0) && (
        <Curva
          valores={serie}
          className="mt-auto -mx-1 h-10 w-[calc(100%+0.5rem)] pt-3 text-marca"
        />
      )}
    </article>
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
