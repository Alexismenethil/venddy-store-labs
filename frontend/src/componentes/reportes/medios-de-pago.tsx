import { MEDIOS } from '@/componentes/caja/medios-de-pago';
import { panel } from '@/componentes/personal/estilos';
import type { MedioDePago } from '@/lib/api-de-caja';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { BarraDeParte, Encabezado } from './piezas';

const POR_MEDIO = Object.fromEntries(MEDIOS.map((medio) => [medio.id, medio])) as Record<
  MedioDePago,
  (typeof MEDIOS)[number]
>;

export function MediosDePago({ medios }: { medios: ReporteDeVentas['mediosDePago'] }) {
  const ordenados = medios.toSorted((a, b) => b.montoCentimos - a.montoCentimos);
  const total = Math.max(
    1,
    medios.reduce((suma, { montoCentimos }) => suma + montoCentimos, 0),
  );
  return (
    <section aria-labelledby="titulo-medios" className={`${panel} min-w-0 p-5 sm:p-7`}>
      <Encabezado
        id="titulo-medios"
        titulo="Medios de pago"
        detalle="Un cobro mixto suma cada parte a su medio."
      />
      <ul className="mt-5 grid gap-4">
        {ordenados.map(({ medio, montoCentimos, cobros }) => {
          const { nombre, icono } = POR_MEDIO[medio];
          const parte = montoCentimos / total;
          return (
            <li
              key={medio}
              className={`grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 ${cobros ? '' : 'text-tinta-suave'}`}
            >
              <span
                className={`grid size-9 place-items-center rounded-full bg-fondo ${cobros ? 'text-marca-texto' : ''}`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-[1.1rem]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icono} />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="flex items-baseline justify-between gap-3 text-apoyo">
                  <span className="font-semibold">{nombre}</span>
                  <span className="tabular-nums">
                    <span className="text-tinta-suave">{Math.round(parte * 100)}&nbsp;% · </span>
                    <strong className="font-semibold">{soles(montoCentimos)}</strong>
                  </span>
                </span>
                <BarraDeParte parte={parte} />
                <span className="mt-1 block text-nota text-tinta-suave">
                  {cobros ? `${cobros} ${cobros === 1 ? 'cobro' : 'cobros'}` : 'Sin cobros'}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
