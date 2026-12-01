import Image from 'next/image';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { IconoBolsa, IconoCheck, IconoMesa } from '@/componentes/ui/iconos';
import type { ComandaDeCocina } from '@/lib/api';
import { esperaDeComanda, horaDeCocina } from './estado-del-tablero';

interface Props {
  comanda: ComandaDeCocina;
  nombre: string;
  estacion?: string;
  ahora: number;
  nueva: boolean;
  saliendo: boolean;
  alListo: () => void;
}

export function Comanda({ comanda, nombre, estacion, ahora, nueva, saliendo, alListo }: Props) {
  const espera = esperaDeComanda(comanda, ahora);
  const demora = espera >= 12 ? 'critica' : espera >= 6 ? 'demora' : 'normal';
  return (
    <article
      className="cocina-comanda"
      data-nueva={nueva}
      data-saliendo={saliendo}
      aria-label={`Comanda ${comanda.numero}, ${comanda.mesa}${comanda.cliente ? `, ${comanda.cliente}` : ''}`}
    >
      <header className="px-5 pb-4 pt-5 sm:px-6">
        <div className="flex items-center justify-between gap-2 text-tinta-suave">
          <span className="rotulo truncate text-marca-texto">{nombre}</span>
          <time className="text-nota tabular-nums" dateTime={comanda.creadaEn}>
            {horaDeCocina(comanda.creadaEn)}
          </time>
        </div>
        <div className="my-3 flex items-center justify-between gap-2">
          <h3 className="flex items-baseline gap-1.5 font-display text-5xl leading-none tabular-nums">
            <span className="text-tema italic text-tinta-suave">N.º</span>
            {comanda.numero}
          </h3>
          <span
            className="cocina-espera rounded-full px-3 py-1.5 text-apoyo font-bold tabular-nums"
            data-demora={demora}
            role="timer"
            aria-label={`En cola ${espera} min${demora === 'normal' ? '' : demora === 'demora' ? ', demora' : ', demora crítica'}`}
          >
            {espera} min
          </span>
        </div>
        {comanda.cliente && (
          <p className="mb-3 truncate font-display text-tema leading-tight text-tinta">
            {comanda.cliente}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-marca px-2.5 py-1.5 text-apoyo font-bold text-sobre-marca">
              <IconoMesa className="size-4" />
              {comanda.mesa}
            </span>
            {comanda.consumo === 'llevar' && (
              <span className="cocina-llevar inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-apoyo font-bold">
                <IconoBolsa className="size-4" />
                Para llevar
              </span>
            )}
          </span>
          {estacion && <span className="rotulo text-tinta-suave">{estacion}</span>}
        </div>
      </header>
      <ul className="cocina-punteado mx-5 space-y-4 py-4 sm:mx-6">
        {comanda.lineas.map((linea) => (
          <li
            key={linea.indice}
            className="grid grid-cols-[2rem_3rem_minmax(0,1fr)] items-start gap-2.5"
          >
            <span className="font-display text-2xl font-semibold leading-tight text-marca-texto">
              {linea.cantidad}
              <span className="text-apoyo">×</span>
            </span>
            {linea.foto ? (
              <Image
                src={linea.foto}
                width={48}
                height={48}
                alt=""
                className="size-12 rounded-lg bg-fondo object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid size-12 place-items-center rounded-lg bg-fondo font-display text-xl italic text-marca-texto"
              >
                {inicial(linea.producto)}
              </span>
            )}
            <div>
              <p className="text-lectura font-bold leading-snug">{linea.producto}</p>
              <p className="text-nota text-tinta-suave">{linea.tamano}</p>
              {linea.sabores.length > 0 && (
                <p className="mt-1 text-apoyo font-semibold leading-tight text-marca-texto">
                  {linea.sabores.join(' · ')}
                </p>
              )}
              {linea.extras.length > 0 && (
                <p className="mt-1 text-apoyo leading-tight text-tinta-suave">
                  + {linea.extras.join(' · ')}
                </p>
              )}
              {linea.nota && (
                <p className="mt-2 border-l-2 border-acento pl-2 text-apoyo italic text-tinta">
                  «{linea.nota}»
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="px-5 pb-6 sm:px-6">
        <button
          type="button"
          onClick={alListo}
          disabled={saliendo}
          aria-label={`Marcar lista la comanda ${comanda.numero}`}
          className="toque flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-marca px-4 text-realce font-bold text-sobre-marca hover:brightness-110"
        >
          <IconoCheck className="size-5" /> Listo
        </button>
      </div>
      {saliendo && (
        <span className="cocina-sello" aria-hidden="true">
          LISTO
        </span>
      )}
    </article>
  );
}
