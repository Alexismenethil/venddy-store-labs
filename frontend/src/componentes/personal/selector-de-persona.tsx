'use client';

import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { IconoBuscar, IconoCheck, IconoSiguiente } from '@/componentes/ui/iconos';
import type { PersonaParaIngreso } from '@/lib/api';
import { unirClases } from '@/lib/clases';

const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es-PE');

export function SelectorDePersona({
  personas,
  elegida,
  deshabilitado,
  alElegir,
}: {
  personas: PersonaParaIngreso[];
  elegida: string | null;
  deshabilitado: boolean;
  alElegir: (id: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [activa, setActiva] = useState(0);
  const lista = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const persona = personas.find(({ id }) => id === elegida);
  const filtradas = personas.filter(({ nombre }) =>
    sinTildes(nombre).includes(sinTildes(busqueda.trim())),
  );

  useEffect(() => {
    if (!abierto) return;
    const fuera = (evento: PointerEvent) => {
      if (!caja.current?.contains(evento.target as Node)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]);

  function abrir() {
    setBusqueda('');
    setActiva(
      Math.max(
        0,
        personas.findIndex(({ id }) => id === elegida),
      ),
    );
    setAbierto(true);
  }

  function cerrar(devolverFoco = true) {
    setAbierto(false);
    if (devolverFoco) boton.current?.focus();
  }

  function elegir(id: string) {
    alElegir(id);
    cerrar();
  }

  function teclado(evento: KeyboardEvent<HTMLInputElement>) {
    const ultima = filtradas.length - 1;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      const paso = evento.key === 'ArrowDown' ? 1 : -1;
      setActiva((actual) => Math.min(ultima, Math.max(0, actual + paso)));
    } else if (evento.key === 'Enter') {
      evento.preventDefault();
      const opcion = filtradas[activa];
      if (opcion) elegir(opcion.id);
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      cerrar();
    }
  }

  return (
    <div ref={caja} className="relative">
      <button
        ref={boton}
        type="button"
        disabled={deshabilitado}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        onClick={() => (abierto ? cerrar() : abrir())}
        className="group flex h-16 w-full items-center gap-3.5 rounded-[1.25rem] bg-fondo px-3 text-left ring-1 ring-linea transition-[box-shadow,background-color] duration-300 ease-suave hover:bg-superficie hover:shadow-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:opacity-55 aria-expanded:bg-superficie aria-expanded:shadow-media"
      >
        <span
          aria-hidden="true"
          className={unirClases(
            'grid size-11 shrink-0 place-items-center rounded-full font-display text-xl italic',
            persona ? 'bg-marca text-sobre-marca' : 'bg-tinta/6 text-tinta-suave',
          )}
        >
          {persona ? inicial(persona.nombre) : '?'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="rotulo block text-tinta-suave">¿Quién entra?</span>
          <span className="mt-1 block truncate font-display text-voz leading-tight text-tinta">
            {persona?.nombre ?? 'Elige tu nombre'}
          </span>
        </span>
        <IconoSiguiente
          className={unirClases(
            'size-5 shrink-0 text-tinta-suave transition-transform duration-300 ease-liquido',
            abierto ? '-rotate-90' : 'rotate-90',
          )}
        />
      </button>

      {abierto && (
        <div className="entra absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-[1.25rem] bg-superficie shadow-media ring-1 ring-linea">
          <label className="flex items-center gap-2.5 border-b border-linea px-4">
            <IconoBuscar className="size-4 shrink-0 text-tinta-suave" />
            <span className="sr-only">Busca tu nombre</span>
            <input
              // biome-ignore lint/a11y/noAutofocus: el panel se abre para escribir el nombre.
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={lista}
              aria-autocomplete="list"
              aria-activedescendant={filtradas[activa] ? `${lista}-${activa}` : undefined}
              value={busqueda}
              placeholder="Busca tu nombre"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setActiva(0);
              }}
              onKeyDown={teclado}
              className="h-12 min-w-0 flex-1 bg-transparent text-lectura text-tinta outline-none placeholder:text-tinta-suave/70"
            />
          </label>
          <div
            id={lista}
            role="listbox"
            aria-label="Personal activo"
            className="max-h-64 overflow-y-auto overscroll-contain p-1.5"
          >
            {filtradas.map(({ id, nombre }, indice) => (
              <div
                key={id}
                id={`${lista}-${indice}`}
                role="option"
                tabIndex={-1}
                aria-selected={id === elegida}
                onPointerMove={() => setActiva(indice)}
                onClick={() => elegir(id)}
                onKeyDown={() => undefined}
                className={unirClases(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-[0.9rem] px-2.5 text-lectura text-tinta transition-colors duration-150',
                  indice === activa && 'bg-marca/8',
                )}
              >
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-marca/12 font-display italic text-marca-texto"
                >
                  {inicial(nombre)}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{nombre}</span>
                {id === elegida && <IconoCheck className="size-4 shrink-0 text-marca-texto" />}
              </div>
            ))}
            {filtradas.length === 0 && (
              <p className="px-3 py-4 text-center text-apoyo text-tinta-suave">
                Nadie con «{busqueda.trim()}».
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
