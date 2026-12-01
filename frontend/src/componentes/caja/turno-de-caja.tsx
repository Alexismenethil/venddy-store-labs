'use client';

import { type FormEvent, useId, useState } from 'react';
import { botonMarca, campo, panel } from '@/componentes/personal/estilos';
import { IconoCaja, IconoCheck } from '@/componentes/ui/iconos';
import type { Arqueo, TurnoDeCaja } from '@/lib/api-de-caja';
import { centimosDesdeSoles, soles } from '@/lib/montos';

interface Base {
  ocupado: boolean;
  problema: string;
}

export function AbrirTurno({
  ocupado,
  problema,
  alAbrir,
}: Base & { alAbrir: (fondo: number) => void }) {
  const [texto, setTexto] = useState('');
  const centimos = texto.trim() ? centimosDesdeSoles(texto) : 0;
  function enviar(e: FormEvent) {
    e.preventDefault();
    if (centimos !== null && !ocupado) alAbrir(centimos);
  }
  return (
    <section className={`caja-apertura ${panel} mx-auto my-8 w-full max-w-lg p-6 sm:my-12 sm:p-9`}>
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-fondo text-marca-texto">
        <IconoCaja className="size-7" />
      </div>
      <h2 className="font-display text-4xl">Abrir caja</h2>
      <p className="mt-2 text-apoyo text-tinta-suave">
        Puedes abrir con S/ 0.00 si no dejas efectivo para vuelto.
      </p>
      <form className="mt-6 space-y-4" onSubmit={enviar}>
        <CampoDeMonto etiqueta="Fondo inicial" valor={texto} cambiar={setTexto} />
        {problema && (
          <p role="alert" className="text-apoyo text-marca-texto">
            {problema}
          </p>
        )}
        <button
          className={`${botonMarca} w-full`}
          type="submit"
          disabled={ocupado || centimos === null}
        >
          {ocupado ? 'Abriendo…' : 'Abrir turno'}
        </button>
      </form>
    </section>
  );
}

export function CampoDeMonto({
  etiqueta,
  valor,
  cambiar,
  ayuda = '0.00',
}: {
  ayuda?: string;
  etiqueta: string;
  valor: string;
  cambiar: (valor: string) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-apoyo font-semibold">
        {etiqueta}
      </label>
      <span className="relative block">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-4 flex items-center text-tinta-suave"
        >
          S/
        </span>
        <input
          id={id}
          className={`${campo} pl-11 tabular-nums`}
          inputMode="decimal"
          autoComplete="off"
          value={valor}
          maxLength={24}
          placeholder={ayuda}
          onChange={(e) => cambiar(e.target.value)}
        />
      </span>
    </div>
  );
}

export function CerrarTurno({
  turno,
  ocupado,
  problema,
  alCerrar,
}: Base & {
  turno: TurnoDeCaja;
  alCerrar: (contado: number, observacion: string) => void;
}) {
  const [texto, setTexto] = useState('');
  const [observacion, setObservacion] = useState('');
  const contado = centimosDesdeSoles(texto);
  const diferencia = contado === null ? null : contado - turno.efectivoEsperadoCentimos;
  const valido = contado !== null && (diferencia === 0 || observacion.trim().length > 0);
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valido && !ocupado) alCerrar(contado, observacion.trim());
      }}
    >
      <div className="rounded-2xl border border-linea bg-fondo p-4">
        <p className="rotulo text-tinta-suave">Efectivo esperado</p>
        <p className="mt-1 font-display text-total tabular-nums">
          {soles(turno.efectivoEsperadoCentimos)}
        </p>
      </div>
      <CampoDeMonto etiqueta="Efectivo contado" valor={texto} cambiar={setTexto} />
      {diferencia !== null && (
        <>
          <div
            className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-3 ${diferencia === 0 ? 'bg-marca text-sobre-marca' : 'caja-diferencia'}`}
            role="status"
          >
            <p className="text-apoyo font-bold">
              {diferencia === 0 ? 'Arqueo cuadrado' : 'Diferencia'}
            </p>
            <p className="font-display text-cifra font-bold tabular-nums">{soles(diferencia)}</p>
          </div>
          {diferencia !== 0 && (
            <label className="block space-y-2 text-apoyo font-semibold">
              <span>Observación</span>
              <textarea
                className={campo}
                rows={2}
                maxLength={140}
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
              />
            </label>
          )}
        </>
      )}
      {problema && (
        <p role="alert" className="text-apoyo text-marca-texto">
          {problema}
        </p>
      )}
      <button type="submit" className={`${botonMarca} w-full`} disabled={ocupado || !valido}>
        {ocupado ? 'Cerrando…' : 'Confirmar cierre'}
      </button>
    </form>
  );
}

export function ArqueoConfirmado({ arqueo, cerrar }: { arqueo: Arqueo; cerrar: () => void }) {
  const resumen = [
    { nombre: 'Efectivo esperado', cantidad: arqueo.esperadoCentimos },
    { nombre: 'Efectivo contado', cantidad: arqueo.contadoCentimos },
    { nombre: 'Diferencia', cantidad: arqueo.diferenciaCentimos },
  ];
  return (
    <div className="space-y-5">
      <p className="flex items-center gap-2 font-semibold text-marca-texto">
        <IconoCheck className="size-5" />
        Turno cerrado
      </p>
      <dl className="divide-y divide-linea rounded-2xl border border-linea bg-fondo px-4">
        {resumen.map(({ nombre, cantidad }) => (
          <div key={nombre} className="flex justify-between gap-4 py-3 text-apoyo">
            <dt>{nombre}</dt>
            <dd className="font-bold tabular-nums">{soles(cantidad)}</dd>
          </div>
        ))}
      </dl>
      {arqueo.observacion && <p className="text-apoyo text-tinta-suave">{arqueo.observacion}</p>}
      <button className={botonMarca} type="button" onClick={cerrar}>
        Listo
      </button>
    </div>
  );
}
