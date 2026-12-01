import { inicial } from '@/componentes/carta/foto-de-producto';
import { IconoCocina, IconoDespacho, IconoSonido } from '@/componentes/ui/iconos';
import type { TableroDeCocina } from '@/lib/api';
import { horaDeCocina } from './estado-del-tablero';

interface Props {
  nombre: string;
  persona: string;
  ahora: number;
  canal: 'en-vivo' | 'reconectando' | 'sin-canal';
  estaciones: TableroDeCocina['estaciones'];
  filtro: string;
  cambiarFiltro: (id: string) => void;
  sonido: boolean;
  alternarSonido: () => void;
  aperturaDespacho: () => void;
  despachadas: number;
  salir?: () => void;
}

const ESTADOS = {
  'en-vivo': 'En vivo',
  reconectando: 'Reconectando…',
  'sin-canal': 'Sin canal: relee cada 25 s',
};

export function BarraDeCocina({
  nombre,
  persona,
  ahora,
  canal,
  estaciones,
  filtro,
  cambiarFiltro,
  sonido,
  alternarSonido,
  aperturaDespacho,
  despachadas,
  salir,
}: Props) {
  return (
    <header className="cocina-barra shrink-0 text-sobre-marca">
      <div className="mx-auto grid max-w-[100rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-8 sm:py-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full border border-current/30 bg-sobre-marca/10 font-display text-lg italic sm:size-11 sm:text-xl"
          >
            {inicial(nombre)}
          </span>
          <div className="min-w-0">
            <p className="rotulo block truncate text-sobre-marca/85">{nombre}</p>
            <h1 className="font-display text-3xl leading-none sm:text-4xl">Cocina</h1>
          </div>
          {ahora > 0 && (
            <time className="hidden self-end pb-0.5 text-lectura tabular-nums text-sobre-marca/85 sm:inline">
              {horaDeCocina(ahora)}
            </time>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="mr-2 hidden text-apoyo font-semibold md:inline">{persona}</span>
          <button
            className="cocina-accion inline-grid"
            type="button"
            onClick={alternarSonido}
            aria-label={sonido ? 'Silenciar sonido' : 'Activar sonido'}
            title={sonido ? 'Silenciar sonido' : 'Activar sonido'}
            aria-pressed={sonido}
          >
            <IconoSonido silenciado={!sonido} className="size-5" />
          </button>
          <button
            className="cocina-accion relative inline-grid lg:hidden"
            type="button"
            onClick={aperturaDespacho}
            aria-label={`Despacho (${despachadas})`}
            title="Despacho"
          >
            <IconoDespacho className="size-5" />
            {despachadas > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 min-w-5 rounded-full bg-acento px-1 text-center text-sello font-bold leading-5 text-sobre-acento"
              >
                {despachadas}
              </span>
            )}
          </button>
          {salir && (
            <button
              className="cocina-accion inline-grid px-2.5 text-nota font-semibold sm:px-4 sm:text-apoyo"
              type="button"
              onClick={salir}
            >
              Cerrar sesión
            </button>
          )}
        </div>
        <div className="col-span-2 flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-current/20 pt-2">
          <span className="flex items-center gap-2 text-apoyo font-semibold" role="status">
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${canal === 'en-vivo' ? 'cocina-pulso bg-sobre-marca' : 'bg-sobre-marca/50'}`}
            />
            {ESTADOS[canal]}
          </span>
          <span className="ml-auto text-nota md:hidden">{persona}</span>
          {estaciones.length > 1 && (
            <label className="flex items-center gap-2 text-nota font-semibold">
              <IconoCocina className="size-4" />
              <span className="sr-only">Estación</span>
              <select
                value={filtro}
                className="min-h-11 max-w-[min(46vw,16rem)] rounded-lg border border-current/30 bg-marca px-2 text-sobre-marca"
                onChange={(e) => cambiarFiltro(e.target.value)}
              >
                <option value="">Todas las estaciones</option>
                {estaciones.map(({ id, nombre }) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          {estaciones.length === 1 && (
            <span className="hidden text-apoyo font-semibold sm:inline">
              {estaciones[0]?.nombre}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
