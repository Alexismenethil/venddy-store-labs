import { horaDeCocina } from '@/componentes/cocina/estado-del-tablero';
import { botonSimple } from '@/componentes/personal/estilos';
import type { Cobro } from '@/lib/api-de-caja';
import { soles } from '@/lib/montos';
import { nombreDelMedio } from './medios-de-pago';

export function CobrosDelTurno({
  cobros,
  ocupado,
  problema,
  reimprimir,
}: {
  cobros: Cobro[] | null;
  ocupado: boolean;
  problema: string;
  reimprimir: (id: string) => void;
}) {
  return (
    <>
      {problema && (
        <p role="alert" className="mb-3 text-apoyo">
          {problema}
        </p>
      )}
      {!cobros && !problema && (
        <p role="status" className="text-apoyo text-tinta-suave">
          Cargando cobros…
        </p>
      )}
      {cobros?.length === 0 && (
        <p className="text-apoyo text-tinta-suave">Todavía no hay cobros en este turno.</p>
      )}
      <ul className="space-y-3">
        {cobros?.map((cobro) => (
          <li key={cobro.id} className="rounded-2xl border border-linea bg-fondo p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xl">{cobro.numeroDeNota}</h3>
              <strong className="tabular-nums">{soles(cobro.totalCentimos)}</strong>
            </div>
            <p className="mt-1 text-apoyo text-tinta-suave">
              {cobro.mesa} · {horaDeCocina(cobro.creadoEn)}
            </p>
            <p className="text-nota text-tinta-suave">
              {cobro.pagos.map(({ medio }) => nombreDelMedio(medio)).join(' · ')}
            </p>
            <button
              type="button"
              className={`${botonSimple} mt-3`}
              aria-label={`Reimprimir ${cobro.numeroDeNota}`}
              onClick={() => reimprimir(cobro.id)}
              disabled={ocupado}
            >
              Reimprimir
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
