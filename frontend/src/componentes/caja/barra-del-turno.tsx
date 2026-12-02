import { inicial } from '@/componentes/carta/foto-de-producto';
import { horaDeCocina } from '@/componentes/cocina/estado-del-tablero';
import { IconoCaja, IconoMoneda, IconoRecibo, IconoSalir } from '@/componentes/ui/iconos';
import type { TurnoDeCaja } from '@/lib/api-de-caja';
import { soles } from '@/lib/montos';

interface Props {
  nombre: string;
  persona: string;
  turno: TurnoDeCaja | null;
  alMovimiento: () => void;
  alCierre: () => void;
  alHistorial: () => void;
  alSalir?: () => void;
}

const boton =
  'inline-flex min-h-11 items-center gap-2 rounded-xl border border-current/30 px-3 text-apoyo font-semibold hover:bg-sobre-marca/10 sm:px-4';

export function BarraDelTurno({
  nombre,
  persona,
  turno,
  alMovimiento,
  alCierre,
  alHistorial,
  alSalir,
}: Props) {
  return (
    <header className="caja-barra shrink-0 text-sobre-marca">
      <div className="mx-auto flex max-w-[92rem] flex-col gap-4 px-4 py-4 sm:px-8 sm:py-5 xl:flex-row xl:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-current/35 bg-sobre-marca/10 font-display text-xl italic"
          >
            {inicial(nombre)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="rotulo block truncate">{nombre}</p>
            <h1 className="font-display text-4xl leading-none sm:text-5xl">Caja</h1>
          </div>
          <div className="shrink-0 border-l border-current/25 pl-3 sm:pl-5">
            {turno ? (
              <>
                <p className="text-nota font-semibold">
                  Turno abierto desde {horaDeCocina(turno.abiertoEn)}
                </p>
                <p className="mt-0.5 font-display text-cifra font-semibold tabular-nums sm:text-tema">
                  {soles(turno.efectivoEsperadoCentimos)}
                </p>
                <p className="text-nota">Efectivo esperado</p>
              </>
            ) : (
              <p className="text-apoyo font-semibold">Turno cerrado</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {turno && (
            <button type="button" onClick={alMovimiento} className={boton}>
              <IconoMoneda className="size-4" />
              Movimiento
            </button>
          )}
          <button type="button" onClick={alHistorial} className={boton}>
            <IconoRecibo className="size-4" />
            Cobros del turno
          </button>
          {turno && (
            <button type="button" onClick={alCierre} className={boton}>
              <IconoCaja className="size-4" />
              Cerrar turno
            </button>
          )}
          <span className="ml-auto text-nota font-semibold xl:ml-1">{persona}</span>
          {alSalir && (
            <button type="button" onClick={alSalir} className={boton}>
              <IconoSalir className="size-4" />
              Cerrar sesión
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
