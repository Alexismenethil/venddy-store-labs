'use client';

import { useId, useState } from 'react';
import { botonMarca, campo } from '@/componentes/personal/estilos';
import type { PeriodoDelReporte } from '@/lib/api-de-reportes';
import { ATAJOS, fechaDeHoy, nombreDelPeriodo, periodoDelAtajo, revisarRango } from './fechas';
import type { Eleccion } from './use-reporte';

const opcion =
  'min-h-10 rounded-full px-3.5 text-apoyo font-semibold text-tinta transition-colors hover:bg-fondo aria-pressed:bg-marca aria-pressed:text-sobre-marca aria-expanded:bg-marca aria-expanded:text-sobre-marca sm:px-4';

export function Periodos({
  eleccion,
  periodo,
  elegir,
}: {
  eleccion: Eleccion;
  periodo: PeriodoDelReporte;
  elegir: (eleccion: Eleccion, periodo: PeriodoDelReporte) => void;
}) {
  const [rango, setRango] = useState(false);
  const [desde, setDesde] = useState(periodo.desde);
  const [hasta, setHasta] = useState(periodo.hasta);
  const [error, setError] = useState('');
  const idDelRango = useId();
  const hoy = fechaDeHoy();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <fieldset className="grid w-full min-w-0 grid-cols-3 gap-1 rounded-3xl border border-linea bg-superficie p-1 shadow-suave sm:flex sm:w-auto sm:rounded-full">
          <legend className="sr-only">Período del reporte</legend>
          {ATAJOS.map(({ id, nombre }) => (
            <button
              key={id}
              type="button"
              aria-pressed={!rango && eleccion === id}
              onClick={() => {
                setRango(false);
                setError('');
                elegir(id, periodoDelAtajo(id, hoy));
              }}
              className={opcion}
            >
              {nombre}
            </button>
          ))}
          <button
            type="button"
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
            Rango
          </button>
        </fieldset>
        <p aria-live="polite" className="text-apoyo text-tinta-suave">
          <span className="font-semibold text-tinta">{nombreDelPeriodo(periodo)}</span> · hora de
          Lima
        </p>
      </div>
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
            if (!problema) elegir('rango', elegido);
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
