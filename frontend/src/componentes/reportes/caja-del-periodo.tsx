'use client';

import { useState } from 'react';
import { panel } from '@/componentes/personal/estilos';
import { IconoAviso, IconoCheck } from '@/componentes/ui/iconos';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { Encabezado } from './piezas';

type Turno = ReporteDeVentas['turnos'][number];

const VISIBLES = 7;

const enLima = new Intl.DateTimeFormat('es-PE', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Lima',
});
const diaEnLima = new Intl.DateTimeFormat('es-PE', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'America/Lima',
});

function Arqueo({ turno }: { turno: Turno }) {
  const diferencia = turno.diferenciaCentimos;
  if (turno.cerradoEn === null || diferencia === null)
    return (
      <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full sm:justify-self-end bg-fondo px-3 py-1 text-nota font-semibold">
        <span aria-hidden="true" className="latido size-2 rounded-full bg-acento" />
        Abierto
      </span>
    );
  if (diferencia === 0)
    return (
      <span className="reporte-sube inline-flex items-center gap-1.5 justify-self-start rounded-full sm:justify-self-end px-3 py-1 text-nota font-semibold">
        <IconoCheck className="size-3.5" />
        Cuadra
      </span>
    );
  return (
    <span
      className={`inline-flex items-center gap-1.5 justify-self-start rounded-full sm:justify-self-end px-3 py-1 text-nota font-semibold tabular-nums ${diferencia < 0 ? 'reporte-faltante' : 'bg-fondo'}`}
    >
      {diferencia < 0 && <IconoAviso className="size-3.5" />}
      {diferencia < 0 ? 'Faltante' : 'Sobrante'} {diferencia > 0 ? '+' : ''}
      {soles(diferencia)}
    </span>
  );
}

function resumenDe(turnos: Turno[]) {
  if (turnos.length === 0) return 'Turnos abiertos en estas fechas, con su arqueo.';
  const cuadran = turnos.filter(({ diferenciaCentimos }) => diferenciaCentimos === 0).length;
  const faltantes = turnos.filter(({ diferenciaCentimos }) => (diferenciaCentimos ?? 0) < 0);
  const faltante = faltantes.reduce((suma, turno) => suma + (turno.diferenciaCentimos ?? 0), 0);
  return [
    `${turnos.length} ${turnos.length === 1 ? 'turno' : 'turnos'}`,
    `${cuadran} ${cuadran === 1 ? 'cuadra' : 'cuadran'}`,
    faltantes.length > 0 && `${faltantes.length} con faltante (${soles(faltante)})`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function CajaDelPeriodo({ turnos }: { turnos: ReporteDeVentas['turnos'] }) {
  const [todos, setTodos] = useState(false);
  const recientes = turnos.toSorted((a, b) => b.abiertoEn.localeCompare(a.abiertoEn));
  return (
    <section aria-labelledby="titulo-caja" className={`${panel} min-w-0 p-5 sm:p-7`}>
      <Encabezado id="titulo-caja" titulo="Caja del período" detalle={resumenDe(turnos)} />
      {turnos.length === 0 ? (
        <p className="mt-4 text-apoyo text-tinta-suave">No se abrió la caja en estas fechas.</p>
      ) : (
        <ul className="mt-3 divide-y divide-linea">
          {(todos ? recientes : recientes.slice(0, VISIBLES)).map((turno) => {
            const abierto = new Date(turno.abiertoEn);
            return (
              <li
                key={turno.id}
                className={`grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${turno.diferenciaCentimos !== null && turno.diferenciaCentimos < 0 ? 'reporte-turno-con-faltante' : ''}`}
              >
                <div className="min-w-0">
                  <p className="text-apoyo font-semibold">
                    {diaEnLima.format(abierto).replaceAll('.', '')} · {enLima.format(abierto)}
                    {turno.cerradoEn ? ` – ${enLima.format(new Date(turno.cerradoEn))}` : ''}
                  </p>
                  <p className="mt-0.5 text-nota text-tinta-suave tabular-nums">
                    Fondo {soles(turno.fondoCentimos)} · {turno.cobros}{' '}
                    {turno.cobros === 1 ? 'cobro' : 'cobros'}
                    {turno.esperadoCentimos !== null &&
                      ` · Esperado ${soles(turno.esperadoCentimos)}`}
                    {turno.contadoCentimos !== null && ` · Contado ${soles(turno.contadoCentimos)}`}
                  </p>
                </div>
                <Arqueo turno={turno} />
              </li>
            );
          })}
        </ul>
      )}
      {recientes.length > VISIBLES && (
        <button
          type="button"
          aria-expanded={todos}
          onClick={() => setTodos(!todos)}
          className="mt-2 min-h-11 rounded-full px-1 text-apoyo font-semibold text-marca-texto hover:underline"
        >
          {todos ? 'Ver solo los recientes' : `Ver los ${recientes.length} turnos`}
        </button>
      )}
    </section>
  );
}
