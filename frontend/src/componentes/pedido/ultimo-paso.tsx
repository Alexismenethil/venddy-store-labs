'use client';

import { type ComponentType, type SVGProps, useEffect, useId, useRef, useState } from 'react';
import { Avatar } from '@/componentes/cuenta/avatar';
import { useCuentaOpcional } from '@/componentes/cuenta/cuenta-del-cliente';
import { IconoBolsa, IconoCheck, IconoLapiz, IconoMesa } from '@/componentes/ui/iconos';
import type { Consumo } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import type { QuienPide } from './pedido-de-la-pestana';

export const nombreValido = (nombre: string) => nombre.trim().length >= 2;

export function useQuienPide(nombreRecordado: string) {
  const cuenta = useCuentaOpcional();
  const deLaCuenta = cuenta?.sesion?.cliente.nombre.slice(0, 40) ?? '';
  const inicial = deLaCuenta || nombreRecordado;
  const [nombre, setNombre] = useState(inicial);
  const [consumo, setConsumo] = useState<Consumo>('mesa');
  const [editando, setEditando] = useState(!nombreValido(inicial));
  const [tocado, setTocado] = useState(false);
  const [previo, setPrevio] = useState(inicial);
  if (inicial !== previo) {
    setPrevio(inicial);
    setNombre(inicial);
    setEditando(!nombreValido(inicial));
  }
  return {
    quien: { nombre, consumo } satisfies QuienPide,
    deLaCuenta: Boolean(deLaCuenta) && nombre === deLaCuenta,
    foto: cuenta?.sesion?.cliente.foto ?? null,
    editando,
    tocado,
    setNombre,
    setConsumo,
    editar: () => setEditando(true),
    tocar: () => setTocado(true),
  };
}

type EstadoDeQuien = ReturnType<typeof useQuienPide>;

const MODOS: {
  id: Consumo;
  nombre: string;
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  { id: 'mesa', nombre: 'En la mesa', Icono: IconoMesa },
  { id: 'llevar', nombre: 'Para llevar', Icono: IconoBolsa },
];

export function UltimoPaso({
  estado,
  mesa,
  deshabilitado,
  alConfirmar,
}: {
  estado: EstadoDeQuien;
  mesa: string;
  deshabilitado: boolean;
  alConfirmar: () => void;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const error = useId();
  const { quien, editando, tocado, deLaCuenta, foto } = estado;
  const problema = tocado && !nombreValido(quien.nombre);

  useEffect(() => {
    if (!editando) return;
    const reloj = window.setTimeout(() => campo.current?.focus(), 380);
    return () => window.clearTimeout(reloj);
  }, [editando]);

  return (
    <fieldset disabled={deshabilitado} className="entra space-y-7 disabled:opacity-70">
      <section aria-label="A nombre de" className="space-y-2.5">
        {editando ? (
          <>
            <label htmlFor="nombre-del-pedido" className="rotulo text-marca-texto">
              Tu nombre
            </label>
            <input
              ref={campo}
              id="nombre-del-pedido"
              value={quien.nombre}
              maxLength={40}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="send"
              placeholder="¿Cómo te llamamos?"
              aria-invalid={problema || undefined}
              aria-describedby={problema ? error : undefined}
              onChange={(e) => estado.setNombre(e.target.value)}
              onBlur={() => quien.nombre.trim() && estado.tocar()}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                alConfirmar();
              }}
              className={unirClases(
                'block h-14 w-full rounded-[1.15rem] border bg-fondo px-4 font-display text-voz text-tinta shadow-suave transition-[border-color,box-shadow] duration-200 placeholder:font-texto placeholder:text-apoyo placeholder:text-tinta-suave/70 focus:outline-none focus:ring-4',
                problema
                  ? 'border-marca-texto focus:ring-marca/15'
                  : 'border-linea focus:border-acento focus:ring-acento/15',
              )}
            />
            {problema && (
              <p id={error} className="text-apoyo text-marca-texto">
                Escribe tu nombre con al menos dos letras.
              </p>
            )}
            <p className="text-nota text-tinta-suave">Así te llamarán cuando esté listo.</p>
          </>
        ) : (
          <button
            type="button"
            onClick={estado.editar}
            className="group flex w-full items-center gap-3.5 rounded-[1.25rem] bg-fondo p-3.5 pr-4 text-left shadow-suave ring-1 ring-linea transition-[box-shadow,scale] duration-300 ease-suave hover:shadow-media active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-acento"
          >
            <Avatar nombre={quien.nombre} foto={foto} className="size-12 text-xl" />
            <span className="min-w-0 flex-1">
              <span className="rotulo block text-tinta-suave">
                {deLaCuenta ? 'Con tu cuenta' : 'A nombre de'}
              </span>
              <span className="mt-1 block truncate font-display text-voz leading-tight text-tinta">
                {quien.nombre}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-menudo font-bold tracking-[0.08em] text-tinta-suave uppercase transition-colors group-hover:text-tinta">
              <IconoLapiz className="size-3.5" />
              Cambiar
            </span>
          </button>
        )}
      </section>

      <fieldset className="space-y-2.5">
        <legend className="rotulo mb-2.5 text-marca-texto">¿Cómo lo vas a tomar?</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {MODOS.map(({ id, nombre, Icono }) => {
            const elegido = quien.consumo === id;
            return (
              <label
                key={id}
                className={unirClases(
                  'relative flex cursor-pointer flex-col items-start gap-3 rounded-[1.35rem] border p-4 transition-[background-color,border-color,box-shadow,scale] duration-300 ease-liquido has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acento active:scale-[0.98]',
                  elegido
                    ? 'border-marca bg-marca text-sobre-marca shadow-media'
                    : 'border-linea bg-fondo text-tinta hover:border-acento/50',
                )}
              >
                <input
                  type="radio"
                  name="consumo"
                  value={id}
                  checked={elegido}
                  onChange={() => estado.setConsumo(id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={unirClases(
                    'grid size-10 place-items-center rounded-full',
                    elegido ? 'bg-sobre-marca/15' : 'bg-marca/10 text-marca-texto',
                  )}
                >
                  <Icono className="size-5" />
                </span>
                <span>
                  <span className="block font-display text-realce leading-tight">{nombre}</span>
                  <span
                    className={unirClases(
                      'mt-0.5 block text-nota',
                      elegido ? 'text-sobre-marca/80' : 'text-tinta-suave',
                    )}
                  >
                    {id === 'mesa' ? mesa : 'Te lo entregamos listo'}
                  </span>
                </span>
                {elegido && (
                  <span
                    aria-hidden="true"
                    className="absolute top-3 right-3 grid size-5 place-items-center rounded-full bg-sobre-marca text-marca"
                  >
                    <IconoCheck className="size-3" strokeWidth={3.2} />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
    </fieldset>
  );
}
