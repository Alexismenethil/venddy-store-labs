'use client';

import { useId, useState } from 'react';
import { botonMarca, campo } from '@/componentes/personal/estilos';
import {
  IconoAnterior,
  IconoCalendario,
  IconoCheck,
  IconoSiguiente,
} from '@/componentes/ui/iconos';
import type { PeriodoDelReporte } from '@/lib/api-de-reportes';
import { type Eleccion, ESCALAS, type Escala, fechaDeHoy, revisarRango, tituloDe } from './fechas';

const opcion =
  'inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-apoyo font-semibold text-tinta-suave transition-[background-color,color,box-shadow] duration-300 ease-suave hover:text-tinta aria-pressed:bg-superficie aria-pressed:text-tinta aria-pressed:shadow-suave focus-visible:outline-2 focus-visible:outline-acento sm:flex-none sm:px-4';
const flecha =
  'grid size-11 shrink-0 place-items-center rounded-full border border-linea bg-superficie text-tinta shadow-suave transition-[translate,opacity,background-color] duration-200 enabled:hover:-translate-y-0.5 enabled:hover:bg-fondo disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-acento';

interface Props {
  eleccion: Eleccion;
  ancla: string;
  periodo: PeriodoDelReporte;
  puedeAvanzar: boolean;
  elegirEscala: (escala: Escala) => void;
  elegirRango: (periodo: PeriodoDelReporte) => void;
  mover: (pasos: number) => void;
}

export function Periodos({
  eleccion,
  ancla,
  periodo,
  puedeAvanzar,
  elegirEscala,
  elegirRango,
  mover,
}: Props) {
  const [rango, setRango] = useState(false);
  const [desde, setDesde] = useState(periodo.desde);
  const [hasta, setHasta] = useState(periodo.hasta);
  const [error, setError] = useState('');
  const idDelRango = useId();
  const hoy = fechaDeHoy();
  const enCurso = periodo.hasta === hoy;
  const escala = ESCALAS.find(({ id }) => id === eleccion);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <fieldset className="flex w-full min-w-0 gap-1 overflow-x-auto rounded-full bg-tinta/6 p-1 sm:w-fit">
        <legend className="sr-only">Escala del reporte</legend>
        {ESCALAS.map(({ id, nombre }) => (
          <button
            key={id}
            type="button"
            aria-pressed={!rango && eleccion === id}
            onClick={() => {
              setRango(false);
              setError('');
              elegirEscala(id);
            }}
            className={opcion}
          >
            {nombre}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={rango || eleccion === 'rango'}
          aria-expanded={rango}
          aria-controls={idDelRango}
          onClick={() => {
            setDesde(periodo.desde);
            setHasta(periodo.hasta);
            setError('');
            setRango(!rango);
          }}
          className={opcion}
        >
          <IconoCalendario className="size-4" />
          Rango
        </button>
      </fieldset>
      {!rango && (
        <div className="flex items-center gap-3">
          {escala && (
            <button
              type="button"
              aria-label="Período anterior"
              title={`${escala.unidad} anterior`}
              className={flecha}
              onClick={() => mover(-1)}
            >
              <IconoAnterior className="size-4.5" />
            </button>
          )}
          <div className="min-w-0 flex-1 text-center sm:flex-none sm:text-left">
            <p aria-live="polite" className="truncate font-display text-tema leading-tight">
              {tituloDe(eleccion, ancla, periodo)}
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1.5 text-nota text-tinta-suave sm:justify-start">
              {enCurso && eleccion !== 'dia' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-acento/12 px-2 py-0.5 font-semibold text-tinta">
                  <IconoCheck className="size-3" strokeWidth={3} />
                  Hasta hoy
                </span>
              )}
              Hora de Lima
            </p>
          </div>
          {escala && (
            <button
              type="button"
              aria-label="Período siguiente"
              title={`${escala.unidad} siguiente`}
              className={flecha}
              disabled={!puedeAvanzar}
              onClick={() => mover(1)}
            >
              <IconoSiguiente className="size-4.5" />
            </button>
          )}
        </div>
      )}
      {rango && (
        <form
          id={idDelRango}
          aria-label="Rango del reporte"
          noValidate
          onSubmit={(evento) => {
            evento.preventDefault();
            const elegido = { desde, hasta };
            const problema = revisarRango(elegido, hoy);
            setError(problema ?? '');
            if (!problema) {
              setRango(false);
              elegirRango(elegido);
            }
          }}
          className="entra grid gap-3 rounded-3xl border border-linea bg-superficie p-4 shadow-suave sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <label className="grid gap-1.5 text-nota font-semibold text-tinta-suave">
            Desde
            <input
              type="date"
              required
              value={desde}
              max={hoy}
              onChange={(evento) => setDesde(evento.target.value)}
              className={campo}
            />
          </label>
          <label className="grid gap-1.5 text-nota font-semibold text-tinta-suave">
            Hasta
            <input
              type="date"
              required
              value={hasta}
              min={desde}
              max={hoy}
              onChange={(evento) => setHasta(evento.target.value)}
              className={campo}
            />
          </label>
          <button type="submit" className={botonMarca}>
            <IconoCalendario className="size-4" />
            Ver rango
          </button>
          {error && (
            <p role="alert" className="text-apoyo text-marca-texto sm:col-span-3">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
