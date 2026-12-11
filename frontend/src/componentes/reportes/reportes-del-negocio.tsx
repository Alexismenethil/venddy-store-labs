'use client';

import { botonSimple, panel } from '@/componentes/personal/estilos';
import { IconoActualizar, IconoDescargar, IconoGrafico } from '@/componentes/ui/iconos';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { CajaDelPeriodo } from './caja-del-periodo';
import { CifraPrincipal } from './cifra-principal';
import type { Eleccion } from './fechas';
import { fechaDeHoy, nombreCorto } from './fechas';
import { GraficoDeVentas, serieDeHoras, serieDelReporte } from './grafico-de-ventas';
import { Indicadores } from './indicadores';
import { LecturaConIa } from './lectura-con-ia';
import { MediosDePago } from './medios-de-pago';
import { Periodos } from './periodos';
import { Encabezado } from './piezas';
import { ProductosVendidos } from './productos-vendidos';
import { TendenciaReciente } from './tendencia-reciente';
import { useReporte } from './use-reporte';
import './reportes.css';

export function ReportesDelNegocio({ nombre }: { nombre: string }) {
  const vista = useReporte();
  const { reporte, cargando } = vista;
  const conVentas = (reporte?.resumen.comprobantes ?? 0) > 0;

  return (
    <section aria-labelledby="titulo-reportes" className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="titulo-reportes" className="font-display text-4xl tracking-tight sm:text-5xl">
            Reportes
          </h2>
          <p className="mt-2 text-apoyo text-tinta-suave">
            {nombre} · Ventas cobradas, sin pedidos anulados.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={botonSimple}
            disabled={!conVentas || cargando || vista.descargando}
            onClick={() => {
              void vista.descargar();
            }}
          >
            <IconoDescargar className="size-4" />
            {vista.descargando ? 'Descargando…' : 'Descargar CSV'}
          </button>
          <button
            type="button"
            aria-label="Actualizar el reporte"
            title="Actualizar"
            className={`${botonSimple} !size-11 !px-0`}
            disabled={cargando}
            onClick={() => {
              void vista.actualizar();
            }}
          >
            <IconoActualizar className={`size-4 ${cargando && reporte ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>
      <Periodos
        eleccion={vista.eleccion}
        ancla={vista.ancla}
        periodo={vista.periodo}
        puedeAvanzar={vista.puedeAvanzar}
        elegirEscala={vista.elegirEscala}
        elegirRango={vista.elegirRango}
        mover={vista.mover}
      />
      {vista.avisoDeDescarga && (
        <p role="alert" className="rounded-2xl border border-linea bg-superficie p-4 text-apoyo">
          {vista.avisoDeDescarga}
        </p>
      )}
      {vista.aviso && (
        <div role="alert" className="rounded-2xl border border-linea bg-superficie p-4 text-apoyo">
          {vista.aviso}{' '}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              void vista.actualizar();
            }}
          >
            Reintentar
          </button>
        </div>
      )}
      {reporte ? (
        <div
          aria-busy={cargando}
          className={`grid grid-cols-[minmax(0,1fr)] gap-5 transition-opacity duration-300 ${cargando ? 'pointer-events-none opacity-55' : ''}`}
        >
          {conVentas ? (
            <Contenido reporte={reporte} eleccion={vista.eleccion} />
          ) : (
            <>
              <SinVentas reporte={reporte} eleccion={vista.eleccion} />
              <LecturaConIa
                key={`lectura:${reporte.desde}:${reporte.hasta}`}
                periodo={{ desde: reporte.desde, hasta: reporte.hasta }}
              />
            </>
          )}
        </div>
      ) : (
        !vista.aviso && <Esqueleto />
      )}
    </section>
  );
}

function Contenido({ reporte, eleccion }: { reporte: ReporteDeVentas; eleccion: Eleccion }) {
  return (
    <>
      <article aria-label="Resumen de ventas" className={`${panel} overflow-hidden`}>
        <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center">
          <CifraPrincipal reporte={reporte} eleccion={eleccion} />
          <GraficoDeVentas
            key={`${reporte.desde}:${reporte.hasta}`}
            {...serieDelReporte(reporte, eleccion === 'anio')}
          />
        </div>
        <Indicadores reporte={reporte} />
      </article>
      <LecturaConIa
        key={`lectura:${reporte.desde}:${reporte.hasta}`}
        periodo={{ desde: reporte.desde, hasta: reporte.hasta }}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {reporte.desde === reporte.hasta ? (
          <ProductosVendidos productos={reporte.productos} />
        ) : (
          <section aria-labelledby="titulo-horas" className={`${panel} min-w-0 p-5 sm:p-7`}>
            <Encabezado
              id="titulo-horas"
              titulo="Horas de más venta"
              detalle="Lo cobrado en cada hora, sumando todos los días del período."
            />
            <div className="mt-5">
              <GraficoDeVentas
                key={`horas:${reporte.desde}:${reporte.hasta}`}
                {...serieDeHoras(reporte)}
              />
            </div>
          </section>
        )}
        <MediosDePago medios={reporte.mediosDePago} />
      </div>
      {reporte.desde !== reporte.hasta && <ProductosVendidos productos={reporte.productos} />}
      <CajaDelPeriodo turnos={reporte.turnos} />
    </>
  );
}

function SinVentas({ reporte, eleccion }: { reporte: ReporteDeVentas; eleccion: Eleccion }) {
  const titulo =
    eleccion === 'dia' && reporte.desde === fechaDeHoy()
      ? 'Todavía no hay ventas hoy'
      : reporte.desde === reporte.hasta
        ? 'No hubo ventas ese día'
        : 'No hubo ventas en este período';
  return (
    <>
      <div className={`${panel} grid justify-items-center gap-3 px-6 py-12 text-center`}>
        <span className="grid size-14 place-items-center rounded-full bg-fondo text-marca-texto">
          <IconoGrafico className="size-6" />
        </span>
        <h3 className="font-display text-3xl">{titulo}</h3>
        <p className="max-w-md text-apoyo text-tinta-suave">
          Cada cobro de Caja aparece aquí con su hora, su medio de pago y sus productos.
        </p>
        {reporte.referencia.ventasCentimos > 0 && (
          <p className="text-apoyo">
            {reporte.desde === reporte.hasta ? 'El día de referencia' : 'El período anterior'} (
            {nombreCorto(reporte.referencia)}) vendió{' '}
            <strong className="font-semibold">{soles(reporte.referencia.ventasCentimos)}</strong>.
          </p>
        )}
      </div>
      <TendenciaReciente />
      {reporte.turnos.length > 0 && <CajaDelPeriodo turnos={reporte.turnos} />}
    </>
  );
}

function Esqueleto() {
  return (
    <div role="status" className="grid gap-5">
      <span className="sr-only">Cargando el reporte…</span>
      <div aria-hidden="true" className={`${panel} grid gap-8 p-7 lg:grid-cols-2`}>
        <div className="grid content-start gap-4">
          <span className="h-3 w-28 animate-pulse rounded-full bg-fondo" />
          <span className="h-14 w-60 animate-pulse rounded-2xl bg-fondo" />
          <span className="h-4 w-44 animate-pulse rounded-full bg-fondo" />
        </div>
        <span className="h-48 animate-pulse rounded-2xl bg-fondo" />
      </div>
      <div aria-hidden="true" className="grid gap-5 lg:grid-cols-2">
        <span className={`${panel} h-56 animate-pulse`} />
        <span className={`${panel} h-56 animate-pulse`} />
      </div>
    </div>
  );
}
