'use client';

import { type ReactNode, useState } from 'react';
import { unirClases } from '@/lib/clases';

export interface Parte {
  clave: string;
  nombre: string;
  valor: number;
  color: string;
  icono?: ReactNode;
  detalle?: string;
}

const RADIO = 40;
const VUELTA = 2 * Math.PI * RADIO;
const porciento = (fraccion: number) => `${Math.round(fraccion * 100)} %`;

export function Dona({
  titulo,
  partes,
  formato,
  centro,
  rotulo,
}: {
  titulo: string;
  partes: Parte[];
  formato: (valor: number) => string;
  centro: string;
  rotulo: string;
}) {
  const [activa, setActiva] = useState<string | null>(null);
  const total = partes.reduce((suma, parte) => suma + parte.valor, 0);
  const rendija = partes.filter((parte) => parte.valor > 0).length > 1 ? 1.8 : 0;
  let acumulado = 0;
  const tajadas = partes.map((parte) => {
    const fraccion = total ? parte.valor / total : 0;
    const tajada = { ...parte, fraccion, desde: acumulado };
    acumulado += fraccion;
    return tajada;
  });
  const enfocada = tajadas.find(({ clave }) => clave === activa);

  return (
    <div className="@container">
      <figure className="grid items-center gap-6 @[32rem]:grid-cols-[11rem_minmax(0,1fr)]">
        <div className="relative mx-auto size-44">
          <svg
            viewBox="0 0 100 100"
            role="img"
            aria-label={`${titulo}: ${tajadas.map((t) => `${t.nombre} ${porciento(t.fraccion)}`).join(', ')}`}
            className="size-full -rotate-90 overflow-visible"
          >
            <circle
              cx="50"
              cy="50"
              r={RADIO}
              fill="none"
              strokeWidth="12"
              className="stroke-fondo"
            />
            {tajadas
              .filter((tajada) => tajada.valor > 0)
              .map((tajada) => {
                const largo = Math.max(0.01, tajada.fraccion * VUELTA - rendija);
                return (
                  <circle
                    key={tajada.clave}
                    data-parte={tajada.clave}
                    cx="50"
                    cy="50"
                    r={RADIO}
                    fill="none"
                    stroke={tajada.color}
                    strokeWidth={activa === tajada.clave ? 15 : 12}
                    strokeDasharray={`${largo} ${VUELTA - largo}`}
                    strokeDashoffset={-(tajada.desde * VUELTA + rendija / 2)}
                    onPointerEnter={() => setActiva(tajada.clave)}
                    onPointerLeave={() => setActiva(null)}
                    className="dona-tajada"
                    style={{ opacity: activa === null || activa === tajada.clave ? 1 : 0.3 }}
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-items-center px-7 text-center">
            <span className="min-w-0">
              <strong className="block truncate font-display text-tema leading-none tabular-nums">
                {enfocada ? porciento(enfocada.fraccion) : centro}
              </strong>
              <span className="mt-1.5 block truncate text-menudo font-semibold uppercase tracking-[0.12em] text-tinta-suave">
                {enfocada ? enfocada.nombre : rotulo}
              </span>
            </span>
          </div>
        </div>
        <ul className="grid min-w-0 gap-1">
          {tajadas.map((tajada) => (
            <li
              key={tajada.clave}
              onPointerEnter={() => setActiva(tajada.clave)}
              onPointerLeave={() => setActiva(null)}
              className={unirClases(
                'flex min-w-0 items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors duration-200',
                activa === tajada.clave && 'bg-fondo',
              )}
            >
              {tajada.icono ?? (
                <span
                  aria-hidden="true"
                  className="size-3 shrink-0 rounded-full"
                  style={{ background: tajada.color }}
                />
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-apoyo font-semibold">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: tajada.color }}
                  />
                  <span className="truncate">{tajada.nombre}</span>
                </span>
                {tajada.detalle && (
                  <span className="block text-nota text-tinta-suave">{tajada.detalle}</span>
                )}
              </span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block text-apoyo font-semibold">{formato(tajada.valor)}</span>
                <span className="block text-nota text-tinta-suave">
                  {porciento(tajada.fraccion)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </figure>
    </div>
  );
}
