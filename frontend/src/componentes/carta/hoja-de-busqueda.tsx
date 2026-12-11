'use client';

import Image from 'next/image';
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { IconoBuscar, IconoCerrar, IconoIrA } from '@/componentes/ui/iconos';
import type { ProductoDeCarta, SeccionDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { inicial } from './foto-de-producto';
import { Precio } from './precio';

const MAXIMO = 24;
const turno = (posicion: number) => ({ '--i': Math.min(posicion, 8) }) as CSSProperties;
const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento';

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-PE').trim();

export function buscarEnLaCarta(productos: ProductoDeCarta[], texto: string) {
  const buscado = normalizar(texto);
  if (!buscado) return productos;
  return productos.filter((producto) =>
    normalizar(`${producto.nombre} ${producto.descripcion ?? ''}`).includes(buscado),
  );
}

export function HojaDeBusqueda({
  secciones,
  alCerrar,
  alElegir,
  alIrASeccion,
}: {
  secciones: SeccionDeCarta[];
  alCerrar: () => void;
  alElegir: (id: string) => void;
  alIrASeccion: (id: string) => void;
}) {
  const hoja = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const titulo = useId();
  const [consulta, setConsulta] = useState('');
  const buscado = consulta.trim();
  const seccionDe = new Map(
    secciones.flatMap(({ nombre, productos }) => productos.map(({ id }) => [id, nombre])),
  );
  const encontrados = buscado
    ? buscarEnLaCarta(
        secciones.flatMap(({ productos }) => productos),
        buscado,
      )
    : [];

  useEffect(() => {
    const dialogo = hoja.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    const reloj = window.setTimeout(() => campo.current?.focus(), 380);
    return () => {
      window.clearTimeout(reloj);
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={hoja}
      aria-labelledby={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
      className="hoja fixed inset-x-0 top-auto bottom-0 m-0 flex max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[1.75rem] bg-superficie text-tinta shadow-hoja backdrop:bg-noche/45 backdrop:backdrop-blur-[3px] sm:inset-0 sm:m-auto sm:max-h-[82dvh] sm:max-w-xl sm:rounded-[1.75rem]"
    >
      <header className="flex items-start gap-4 px-5 pt-6 sm:px-7 sm:pt-7">
        <div className="min-w-0 flex-1">
          <p className="rotulo text-marca-texto">Buscar en la carta</p>
          <h2 id={titulo} className="mt-1.5 font-display text-[1.85rem] leading-[1.08] text-tinta">
            ¿Qué se te <em className="text-marca-texto">antoja</em>?
          </h2>
        </div>
        <button
          type="button"
          aria-label="Cerrar la búsqueda"
          onClick={alCerrar}
          className={unirClases(
            'grid size-10 shrink-0 place-items-center rounded-full bg-tinta/6 text-tinta transition-[scale,background-color] duration-200 hover:bg-tinta/10 active:scale-90',
            foco,
          )}
        >
          <IconoCerrar className="size-4.5" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-7">
        <search className="sticky top-0 z-10 -mx-5 bg-linear-to-b from-superficie from-75% to-superficie/0 px-5 pt-4 pb-4 sm:-mx-7 sm:px-7">
          <label className="group flex items-center gap-3 rounded-[1.35rem] bg-fondo px-4 shadow-suave ring-1 ring-linea transition-shadow duration-300 focus-within:ring-2 focus-within:ring-acento">
            <IconoBuscar className="size-5 shrink-0 text-marca-texto transition-transform duration-300 group-focus-within:scale-110" />
            <span className="sr-only">Buscar en la carta</span>
            <input
              ref={campo}
              type="search"
              value={consulta}
              maxLength={60}
              autoComplete="off"
              enterKeyHint="search"
              placeholder="Crepe, fresa, café…"
              onChange={(evento) => setConsulta(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key !== 'Escape' || !consulta) return;
                evento.preventDefault();
                setConsulta('');
              }}
              className="min-w-0 flex-1 bg-transparent py-3.5 text-realce text-tinta outline-none placeholder:text-tinta-suave/60 [&::-webkit-search-cancel-button]:hidden"
            />
            {consulta && (
              <button
                type="button"
                aria-label="Borrar la búsqueda"
                onClick={() => {
                  setConsulta('');
                  campo.current?.focus();
                }}
                className={unirClases(
                  '-mr-1.5 grid size-8 shrink-0 place-items-center rounded-full bg-tinta/6 text-tinta-suave transition-[scale,background-color] duration-200 hover:bg-tinta/10 active:scale-90',
                  foco,
                )}
              >
                <IconoCerrar className="size-4" />
              </button>
            )}
          </label>
        </search>

        {buscado && encontrados.length === 0 && (
          <span className="busqueda-entra mx-auto mt-6 grid size-14 place-items-center rounded-full bg-fondo shadow-suave">
            <IconoBuscar className="size-6 text-tinta-suave/60" />
          </span>
        )}
        <p
          role="status"
          className={unirClases(
            !buscado && 'sr-only',
            buscado && encontrados.length > 0 && 'rotulo text-tinta-suave',
            buscado &&
              encontrados.length === 0 &&
              'mt-4 text-center font-display text-voz text-tinta',
          )}
        >
          {buscado &&
            (encontrados.length > 0
              ? `${encontrados.length} ${encontrados.length === 1 ? 'producto' : 'productos'} con «${buscado}»`
              : `No encontramos «${buscado}» en la carta.`)}
        </p>

        {!buscado && (
          <section aria-labelledby={`${titulo}-secciones`}>
            <h3 id={`${titulo}-secciones`} className="rotulo text-tinta-suave">
              O entra a una sección
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {secciones.map((seccion, posicion) => {
                const foto = seccion.productos.find((producto) => producto.foto)?.foto;
                return (
                  <li key={seccion.id} className="busqueda-entra" style={turno(posicion)}>
                    <button
                      type="button"
                      onClick={() => alIrASeccion(seccion.id)}
                      className={unirClases(
                        'group relative block aspect-4/3 w-full overflow-hidden rounded-[1.35rem] bg-marca text-left shadow-suave transition-transform duration-300 ease-suave active:scale-[0.97]',
                        foco,
                      )}
                    >
                      {foto ? (
                        <Image
                          src={foto}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 11rem, 46vw"
                          className="object-cover transition-transform duration-700 ease-suave group-hover:scale-[1.06]"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 grid place-items-center font-display text-5xl text-sobre-marca"
                        >
                          {inicial(seccion.nombre)}
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-linear-to-t from-noche/75 via-noche/15 to-transparent"
                      />
                      <span className="absolute inset-x-3 bottom-2.5 font-display text-[1.08rem] leading-tight text-luz">
                        {seccion.nombre}
                      </span>
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-noche/35 px-2 py-0.5 text-nota font-semibold tabular-nums text-luz/90 backdrop-blur-md">
                        <span className="sr-only">, </span>
                        {seccion.productos.length}
                        <span className="sr-only">
                          {seccion.productos.length === 1 ? ' producto' : ' productos'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {buscado && encontrados.length > 0 && (
          <section aria-labelledby={`${titulo}-resultados`}>
            <h3 id={`${titulo}-resultados`} className="sr-only">
              Resultados de la búsqueda
            </h3>
            <ul className="mt-2 flex flex-col gap-1">
              {encontrados.slice(0, MAXIMO).map((producto, posicion) => (
                <li key={producto.id} className="busqueda-entra" style={turno(posicion)}>
                  <button
                    type="button"
                    onClick={() => alElegir(producto.id)}
                    className={unirClases(
                      'group flex w-full items-center gap-3.5 rounded-[1.35rem] p-2 text-left transition-[background-color,scale] duration-200 hover:bg-fondo active:scale-[0.985]',
                      foco,
                    )}
                  >
                    <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[1.1rem] bg-marca shadow-suave">
                      {producto.foto ? (
                        <Image
                          src={producto.foto}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span aria-hidden="true" className="font-display text-2xl text-sobre-marca">
                          {inicial(producto.nombre)}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-realce text-tinta">
                        {producto.nombre}
                      </span>
                      <span className="mt-0.5 block truncate text-nota text-tinta-suave">
                        {seccionDe.get(producto.id)}
                      </span>
                    </span>
                    {producto.disponible && producto.desdeCentimos !== null ? (
                      <Precio
                        centimos={producto.desdeCentimos}
                        className="shrink-0 text-realce font-semibold text-tinta"
                      />
                    ) : (
                      <span className="rotulo shrink-0 text-tinta-suave">Agotado</span>
                    )}
                    <IconoIrA className="size-4 shrink-0 text-tinta-suave/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {buscado && encontrados.length === 0 && (
          <div className="busqueda-entra pb-6 text-center">
            <p className="mt-1 text-apoyo text-tinta-suave">
              Prueba con otro nombre o un ingrediente.
            </p>
            <button
              type="button"
              onClick={alCerrar}
              className={unirClases(
                'mt-5 inline-flex min-h-12 items-center rounded-full bg-marca px-6 text-apoyo font-semibold text-sobre-marca shadow-media transition-transform duration-300 ease-liquido hover:-translate-y-0.5',
                foco,
              )}
            >
              Ver la carta completa
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
