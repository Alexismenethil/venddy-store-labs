'use client';

import { useId, useState } from 'react';
import { soles } from '@/lib/montos';
import { cifraCorta, marcasDelEje, solesCortos } from './formato';
import { type Barra, useTamano } from './grafico-de-ventas';

const ARRIBA = 24;
const EJE = 24;

export function GraficoDeArea({ titulo, puntos }: { titulo: string; puntos: Barra[] }) {
  const id = useId();
  const [caja, { ancho, alto: altoDeCaja }] = useTamano();
  const [activo, setActivo] = useState<number | null>(null);
  const n = puntos.length;
  const total = puntos.reduce((suma, punto) => suma + punto.valor, 0);
  const mejor = puntos.reduce((m, punto, i) => (punto.valor > (puntos[m]?.valor ?? 0) ? i : m), 0);
  const marcas = marcasDelEje(puntos[mejor]?.valor ?? 0);
  const techo = marcas.at(-1) || 1;
  const margen = Math.max(...marcas.map((marca) => cifraCorta(marca).length)) * 6 + 14;
  const alto = Math.max(40, altoDeCaja - ARRIBA - EJE);
  const base = ARRIBA + alto;
  const x = (i: number) => margen + (n > 1 ? (i / (n - 1)) * (ancho - margen - 8) : 0);
  const y = (valor: number) => base - (Math.max(0, valor) / techo) * alto;
  const linea = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.valor)}`).join('');
  const salto = Math.max(1, Math.ceil((n * 34) / Math.max(ancho - margen, 1)));
  const actual = activo === null ? undefined : puntos[activo];

  return (
    <figure className="reporte-grafico min-w-0">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-nota">
        <span className="font-semibold text-tinta">{titulo}</span>
        <span className="text-tinta-suave">Mejor día: {puntos[mejor]?.titulo.toLowerCase()}</span>
      </figcaption>
      <div ref={caja} className="relative h-52 sm:h-60">
        <svg
          role="img"
          aria-label={`${titulo}, ${soles(total)} en total`}
          width={ancho}
          height={ancho > 0 ? base + EJE : 0}
          className="absolute inset-0 overflow-visible"
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="area-inicio" />
              <stop offset="1" className="area-fin" />
            </linearGradient>
          </defs>
          {ancho > 0 && (
            <>
              {marcas.map((marca, i) => (
                <g key={marca}>
                  <line
                    x1={margen}
                    x2={ancho}
                    y1={y(marca)}
                    y2={y(marca)}
                    className={i ? 'rejilla' : 'base'}
                  />
                  {i > 0 && (
                    <text x={margen - 8} y={y(marca) + 3.5} textAnchor="end" className="marca">
                      {cifraCorta(marca)}
                    </text>
                  )}
                </g>
              ))}
              <path
                d={`${linea}L${x(n - 1)},${base}L${x(0)},${base}Z`}
                fill={`url(#${id})`}
                className="area-relleno"
              />
              <path d={linea} className="area-linea" />
              {puntos.map((punto, i) =>
                (n - 1 - i) % salto === 0 ? (
                  <text
                    key={punto.clave}
                    x={x(i)}
                    y={base + 16}
                    textAnchor="middle"
                    className="eje"
                  >
                    {punto.eje}
                  </text>
                ) : null,
              )}
              {activo === null && puntos[mejor] && (
                <g>
                  <circle cx={x(mejor)} cy={y(puntos[mejor].valor)} r="5" className="area-punto" />
                  <text
                    x={x(mejor)}
                    y={y(puntos[mejor].valor) - 12}
                    textAnchor="middle"
                    className="dato"
                  >
                    {solesCortos(puntos[mejor].valor)}
                  </text>
                </g>
              )}
              {actual && activo !== null && (
                <g>
                  <line
                    x1={x(activo)}
                    x2={x(activo)}
                    y1={ARRIBA - 6}
                    y2={base}
                    className="area-guia"
                  />
                  <circle cx={x(activo)} cy={y(actual.valor)} r="5.5" className="area-punto" />
                </g>
              )}
            </>
          )}
        </svg>
        <div className="absolute right-2 top-0 flex" style={{ left: margen, height: base }}>
          {puntos.map((punto, i) => (
            <button
              key={punto.clave}
              type="button"
              tabIndex={i === mejor ? 0 : -1}
              aria-label={`${punto.titulo}: ${soles(punto.valor)}, ${punto.detalle}`}
              className="h-full min-w-0 flex-1 touch-pan-y outline-none focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-acento"
              onFocus={() => setActivo(i)}
              onBlur={() => setActivo(null)}
              onKeyDown={(evento) => {
                const destino = { ArrowLeft: i - 1, ArrowRight: i + 1 }[evento.key];
                if (destino === undefined) return;
                evento.preventDefault();
                const vecino = evento.currentTarget.parentElement?.children[
                  Math.min(n - 1, Math.max(0, destino))
                ] as HTMLButtonElement | undefined;
                vecino?.focus();
              }}
              onPointerEnter={() => setActivo(i)}
              onPointerLeave={() => setActivo(null)}
            />
          ))}
        </div>
        {actual && activo !== null && ancho > 0 && (
          <div
            aria-hidden="true"
            className="reporte-ficha"
            style={{
              left: Math.min(Math.max(x(activo), 72), Math.max(72, ancho - 72)),
              top: y(actual.valor) - 12,
            }}
          >
            <span className="block text-menudo text-tinta-suave">{actual.titulo}</span>
            <strong className="block text-lectura font-semibold tabular-nums">
              {soles(actual.valor)}
            </strong>
            <span className="block text-menudo text-tinta-suave">{actual.detalle}</span>
          </div>
        )}
      </div>
      <div className="sr-only">
        <table>
          <caption>{titulo}</caption>
          <thead>
            <tr>
              <th scope="col">Día</th>
              <th scope="col">Ventas</th>
              <th scope="col">Comprobantes</th>
            </tr>
          </thead>
          <tbody>
            {puntos.map((punto) => (
              <tr key={punto.clave}>
                <th scope="row">{punto.titulo}</th>
                <td>{soles(punto.valor)}</td>
                <td>{punto.detalle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
