import Image from 'next/image';
import type { CSSProperties, ReactNode } from 'react';
import { IconoAbajo } from '@/componentes/ui/iconos';

export interface PlatoDePortada {
  nombre: string;
  seccion: string;
  foto: string;
}

const retraso = (ms: number) => ({ animationDelay: `${ms}ms` }) as CSSProperties;

export function PortadaDeLaCarta({
  nombre,
  plato,
  children,
}: {
  nombre: string;
  plato?: PlatoDePortada;
  children?: ReactNode;
}) {
  return (
    <section
      id="inicio"
      aria-labelledby="nombre-del-negocio"
      className="relative isolate overflow-hidden"
    >
      <div className="mx-auto grid min-h-svh max-w-6xl content-center justify-items-center gap-x-14 px-margen pt-22 pb-14 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:grid-rows-[auto_auto] md:justify-items-start md:pt-24">
        <div className="carta-portada-texto flex flex-col items-center text-center md:self-end md:items-start md:text-left">
          <p
            className="carta-linea rotulo flex items-center gap-3 text-marca-texto"
            style={retraso(520)}
          >
            <span aria-hidden="true" className="h-px w-8 bg-current opacity-35" />
            La carta de la casa
            <span aria-hidden="true" className="h-px w-8 bg-current opacity-35" />
          </p>
          <h1
            id="nombre-del-negocio"
            className="carta-revela mt-5 max-w-[11ch] font-display text-[clamp(3.1rem,12.5vw,6.9rem)] leading-[0.94] text-tinta"
          >
            {nombre}
          </h1>
        </div>

        {plato && (
          <div className="carta-portada-escena mt-9 w-[min(72vw,19.5rem)] md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:w-full md:max-w-[27rem] md:justify-self-end">
            <figure className="carta-arco relative aspect-4/5 overflow-hidden rounded-foto bg-superficie shadow-media">
              <Image
                src={plato.foto}
                alt=""
                fill
                loading="eager"
                fetchPriority="high"
                quality={60}
                sizes="(min-width: 48rem) 27rem, 72vw"
                className="object-cover"
              />
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-noche/60 to-transparent"
              />
              <figcaption className="carta-pie-de-foto absolute inset-x-0 bottom-0 px-5 pb-5 text-luz sm:px-6 sm:pb-6">
                <span className="rotulo opacity-80">{plato.seccion}</span>
                <span className="mt-1 block font-display text-[1.3rem] leading-tight sm:text-[1.45rem]">
                  {plato.nombre}
                </span>
              </figcaption>
            </figure>
          </div>
        )}

        <div className="carta-portada-texto flex flex-col items-center text-center md:self-start md:items-start md:text-left">
          <div className="carta-linea mt-7 empty:hidden" style={retraso(640)}>
            {children}
          </div>
          <a
            href="#carta"
            className="carta-linea group mt-7 inline-flex items-center gap-3.5 rounded-full bg-marca py-1.5 pr-1.5 pl-6 text-apoyo font-bold uppercase tracking-[0.14em] text-sobre-marca shadow-media transition-[translate,scale] duration-300 ease-suave hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento sm:pl-7"
            style={retraso(720)}
          >
            Ver la carta
            <span className="grid size-10 place-items-center rounded-full bg-acento text-sobre-acento transition-[rotate,scale] duration-500 ease-liquido group-hover:-rotate-8 group-hover:scale-105 sm:size-11">
              <span className="flecha-invita grid">
                <IconoAbajo className="size-4.5" />
              </span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
