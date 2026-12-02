'use client';

import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { inicialDelDia, inicialDelMes, mesDe, nombreDelDia } from './fechas';
import { cifraCorta, comprobantes, hora, marcasDelEje, solesCortos } from './formato';

export interface Barra {
  clave: string;
  eje: string;
  titulo: string;
  valor: number;
  detalle: string;
}

interface Serie {
  titulo: string;
  unidad: 'hora' | 'dia' | 'mes';
  barras: Barra[];
}

const ARRIBA = 20;
const EJE = 24;

export function serieDeHoras(reporte: ReporteDeVentas): Serie {
  const activas = reporte.porHora.filter((h) => h.ventasCentimos > 0);
  const inicio = Math.min(8, activas[0]?.hora ?? 8);
  const fin = Math.max(20, activas.at(-1)?.hora ?? 20);
  return {
    titulo: 'Ventas por hora',
    unidad: 'hora',
    barras: reporte.porHora.slice(inicio, fin + 1).map((h) => ({
      clave: String(h.hora),
      eje: String(h.hora),
      titulo: `De ${hora(h.hora)} a ${hora((h.hora + 1) % 24)}`,
      valor: h.ventasCentimos,
      detalle: comprobantes(h.comprobantes),
    })),
  };
}

function serieDeMeses(reporte: ReporteDeVentas): Serie {
  const meses = new Map<string, { valor: number; cuantos: number }>();
  for (const { fecha, ventasCentimos, comprobantes: cuantos } of reporte.porDia) {
    const mes = meses.get(fecha.slice(0, 7)) ?? { valor: 0, cuantos: 0 };
    meses.set(fecha.slice(0, 7), {
      valor: mes.valor + ventasCentimos,
      cuantos: mes.cuantos + cuantos,
    });
  }
  return {
    titulo: 'Ventas por mes',
    unidad: 'mes',
    barras: [...meses].map(([mes, { valor, cuantos }]) => ({
      clave: mes,
      eje: inicialDelMes(`${mes}-01`),
      titulo: mesDe(`${mes}-01`),
      valor,
      detalle: comprobantes(cuantos),
    })),
  };
}

export function serieDelReporte(reporte: ReporteDeVentas, porMes = false): Serie {
  if (reporte.desde === reporte.hasta) return serieDeHoras(reporte);
  if (porMes || reporte.porDia.length > 62) return serieDeMeses(reporte);
  const pocos = reporte.porDia.length <= 7;
  return {
    titulo: 'Ventas por día',
    unidad: 'dia',
    barras: reporte.porDia.map((d) => ({
      clave: d.fecha,
      eje: pocos ? inicialDelDia(d.fecha) : String(Number(d.fecha.slice(8))),
      titulo: nombreDelDia(d.fecha),
      valor: d.ventasCentimos,
      detalle: comprobantes(d.comprobantes),
    })),
  };
}

export function useTamano() {
  const ref = useRef<HTMLDivElement>(null);
  const [tamano, setTamano] = useState({ ancho: 0, alto: 0 });
  useEffect(() => {
    const nodo = ref.current;
    if (!nodo || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(([entrada]) => {
      const ancho = Math.round(entrada?.contentRect.width ?? 0);
      const alto = Math.round(entrada?.contentRect.height ?? 0);
      setTamano((previo) =>
        previo.ancho === ancho && previo.alto === alto ? previo : { ancho, alto },
      );
    });
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);
  return [ref, tamano] as const;
}

function trazo(x: number, arriba: number, ancho: number, alto: number) {
  const r = Math.min(4, ancho / 2, alto);
  const abajo = arriba + alto;
  return `M${x},${abajo}V${arriba + r}Q${x},${arriba} ${x + r},${arriba}H${x + ancho - r}Q${x + ancho},${arriba} ${x + ancho},${arriba + r}V${abajo}Z`;
}

export function GraficoDeVentas({ titulo, unidad, barras }: Serie) {
  const [caja, { ancho, alto: altoDeCaja }] = useTamano();
  const [activa, setActiva] = useState<number | null>(null);
  const [foco, setFoco] = useState<number | null>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const n = barras.length;
  const total = barras.reduce((suma, barra) => suma + barra.valor, 0);
  const mejor = barras.reduce((m, barra, i) => (barra.valor > (barras[m]?.valor ?? 0) ? i : m), 0);
  const marcas = marcasDelEje(barras[mejor]?.valor ?? 0);
  const techo = marcas.at(-1) || 1;
  const margen = Math.max(...marcas.map((marca) => cifraCorta(marca).length)) * 6 + 12;
  const ranura = n ? Math.max(0, ancho - margen) / n : 0;
  const grueso = Math.max(2, Math.min(24, ranura * 0.62));
  const alto = Math.max(40, altoDeCaja - ARRIBA - EJE);
  const base = ARRIBA + alto;
  const altura = (valor: number) => (Math.max(0, valor) / techo) * alto;
  const centro = (i: number) => margen + i * ranura + ranura / 2;
  const anchoDeRotulo = Math.max(...barras.map((barra) => barra.eje.length)) * 6.4 + 8;
  const salto = Math.max(1, Math.ceil(anchoDeRotulo / Math.max(ranura, 1)));
  const actual = activa === null ? undefined : barras[activa];

  function recorrer(evento: KeyboardEvent<HTMLButtonElement>, desde: number) {
    if (evento.key === 'Escape') {
      setActiva(null);
      return;
    }
    const destino = { ArrowLeft: desde - 1, ArrowRight: desde + 1, Home: 0, End: n - 1 }[
      evento.key
    ];
    if (destino === undefined) return;
    evento.preventDefault();
    botones.current[Math.min(n - 1, Math.max(0, destino))]?.focus();
  }

  return (
    <figure className="reporte-grafico min-w-0" data-activa={activa === null ? undefined : ''}>
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-nota">
        <span className="font-semibold text-tinta">{titulo}</span>
        <span className="text-tinta-suave">
          {{ hora: 'Pico', dia: 'Mejor día', mes: 'Mejor mes' }[unidad]}:{' '}
          {barras[mejor]?.titulo.toLowerCase()}
        </span>
      </figcaption>
      <div ref={caja} className="relative h-44 sm:h-52 lg:h-56">
        <svg
          role="img"
          aria-label={`${titulo}, ${soles(total)} en total`}
          width={ancho}
          height={ancho > 0 ? base + EJE : 0}
          className="absolute inset-0 overflow-visible"
        >
          {ancho > 0 &&
            marcas.map((marca, i) => {
              const y = base - altura(marca);
              return (
                <g key={marca}>
                  <line
                    x1={margen}
                    x2={ancho}
                    y1={y}
                    y2={y}
                    className={i === 0 ? 'base' : 'rejilla'}
                  />
                  {i > 0 && (
                    <text x={margen - 8} y={y + 3.5} textAnchor="end" className="marca">
                      {cifraCorta(marca)}
                    </text>
                  )}
                </g>
              );
            })}
          {ancho > 0 &&
            barras.map((barra, i) => {
              const largo = altura(barra.valor);
              return (
                <g
                  key={barra.clave}
                  className="pieza"
                  data-activa={activa === i ? '' : undefined}
                  style={{ '--i': i } as CSSProperties}
                >
                  {barra.valor > 0 && (
                    <g className="barras">
                      <path
                        d={trazo(centro(i) - grueso / 2, base - largo, grueso, largo)}
                        className={i === mejor ? 'columna-destacada' : 'columna'}
                      />
                    </g>
                  )}
                  {i === mejor && activa !== i && (
                    <text x={centro(i)} y={base - largo - 7} textAnchor="middle" className="dato">
                      {solesCortos(barra.valor)}
                    </text>
                  )}
                  {(n - 1 - i) % salto === 0 && (
                    <text
                      x={centro(i)}
                      y={base + 16}
                      textAnchor="middle"
                      className={i === mejor ? 'eje eje-destacado' : 'eje'}
                    >
                      {barra.eje}
                    </text>
                  )}
                </g>
              );
            })}
        </svg>
        <div className="absolute right-0 top-0 flex" style={{ left: margen, height: base }}>
          {barras.map((barra, i) => (
            <button
              key={barra.clave}
              ref={(nodo) => {
                botones.current[i] = nodo;
              }}
              type="button"
              tabIndex={i === (foco ?? mejor) ? 0 : -1}
              aria-label={`${barra.titulo}: ${soles(barra.valor)}, ${barra.detalle}`}
              className="h-full min-w-0 flex-1 touch-pan-y rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-acento"
              onFocus={() => {
                setFoco(i);
                setActiva(i);
              }}
              onBlur={() => setActiva(null)}
              onKeyDown={(evento) => recorrer(evento, i)}
              onPointerDown={(evento) => {
                if (evento.pointerType !== 'mouse')
                  setActiva((previa) => (previa === i ? null : i));
              }}
              onPointerEnter={(evento) => {
                if (evento.pointerType === 'mouse') setActiva(i);
              }}
              onPointerLeave={(evento) => {
                if (evento.pointerType === 'mouse') setActiva(null);
              }}
            />
          ))}
        </div>
        {actual && activa !== null && ancho > 0 && (
          <div
            aria-hidden="true"
            className="reporte-ficha"
            style={{
              left: Math.min(Math.max(centro(activa), 72), Math.max(72, ancho - 72)),
              top: base - altura(actual.valor) - 10,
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
              <th scope="col">{{ hora: 'Hora', dia: 'Día', mes: 'Mes' }[unidad]}</th>
              <th scope="col">Ventas</th>
              <th scope="col">Comprobantes</th>
            </tr>
          </thead>
          <tbody>
            {barras.map((barra) => (
              <tr key={barra.clave}>
                <th scope="row">{barra.titulo}</th>
                <td>{soles(barra.valor)}</td>
                <td>{barra.detalle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
