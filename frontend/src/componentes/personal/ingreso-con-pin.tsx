'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { ErrorDeLaApi, listarAcceso, type PersonaParaIngreso } from '@/lib/api';
import { botonSimple, panel } from './estilos';
import { useSesionDelPersonal } from './sesion-del-personal';

export function IngresoConPin({ nombre }: { nombre: string }) {
  const { subdominio, entrar } = useSesionDelPersonal();
  const [personas, setPersonas] = useState<PersonaParaIngreso[] | null>(null);
  const [persona, elegir] = useState<string | null>(null);
  const [digitos, setDigitos] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [reintento, setReintento] = useState(0);
  const enviando = useRef(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: El contador permite refrescar la lista después de un fallo.
  useEffect(() => {
    let activo = true;
    listarAcceso(subdominio)
      .then((lista) => {
        if (activo) setPersonas(lista);
      })
      .catch(() => {
        if (activo) setAviso('No pudimos cargar el personal. Comprueba tu conexión.');
      });
    return () => {
      activo = false;
    };
  }, [subdominio, reintento]);

  async function pulsar(tecla: string) {
    if (!persona || enviando.current) return;
    if (tecla === 'Borrar') {
      setDigitos(digitos.slice(0, -1));
      return;
    }
    if (tecla === 'Limpiar') {
      setDigitos('');
      return;
    }
    const pin = digitos + tecla;
    setDigitos(pin);
    setAviso('');
    if (pin.length !== 6) return;

    enviando.current = true;
    setOcupado(true);
    try {
      await entrar(persona, pin);
    } catch (error) {
      setDigitos('');
      if (error instanceof ErrorDeLaApi && error.estado === 401) setAviso('PIN incorrecto');
      else if (error instanceof ErrorDeLaApi && error.estado === 429) {
        const minutos = Math.max(1, Math.ceil((error.reintentarEn ?? 60) / 60));
        setAviso(
          `Acceso bloqueado. Intenta de nuevo en ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`,
        );
      } else setAviso('No pudimos iniciar sesión. Vuelve a intentarlo.');
    } finally {
      enviando.current = false;
      setOcupado(false);
    }
  }

  const alTeclado = useEffectEvent((evento: KeyboardEvent) => {
    if (!persona || evento.altKey || evento.ctrlKey || evento.metaKey || evento.repeat) return;
    const tecla = evento.key;
    if (!/^\d$/.test(tecla) && tecla !== 'Backspace' && tecla !== 'Escape') return;
    evento.preventDefault();
    void pulsar(tecla === 'Backspace' ? 'Borrar' : tecla === 'Escape' ? 'Limpiar' : tecla);
  });

  useEffect(() => {
    const escuchar = (evento: KeyboardEvent) => alTeclado(evento);
    window.addEventListener('keydown', escuchar);
    return () => window.removeEventListener('keydown', escuchar);
  }, []);

  return (
    <main className="resplandor mx-auto grid min-h-dvh max-w-6xl items-center gap-8 px-margen py-9 lg:grid-cols-[1fr_29rem] lg:gap-14 lg:py-16">
      <header className="text-center lg:text-left">
        <span
          aria-hidden="true"
          className="mx-auto grid size-14 place-items-center rounded-full bg-marca font-display text-3xl italic text-sobre-marca ring-4 ring-superficie shadow-media lg:mx-0 lg:size-20 lg:text-4xl"
        >
          {inicial(nombre)}
        </span>
        <p className="rotulo mt-5 text-marca-texto lg:mt-8">Acceso seguro</p>
        <h1 className="mt-3 font-display text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
          {nombre}
        </h1>
        <span aria-hidden="true" className="filete mx-auto mt-5 max-w-48 lg:mx-0 lg:mt-7" />
        <a
          href="/"
          className="mt-4 inline-flex min-h-11 items-center text-apoyo font-semibold text-marca-texto underline underline-offset-4 lg:mt-6"
        >
          Volver a la carta
        </a>
      </header>

      <section
        aria-labelledby="titulo-ingreso"
        className={`${panel} mx-auto w-full max-w-lg px-5 py-7 sm:px-8 sm:py-8`}
      >
        <h2 id="titulo-ingreso" className="font-display text-3xl">
          Ingreso del personal
        </h2>
        <p className="mt-2 text-apoyo text-tinta-suave">
          Selecciona tu nombre y marca tu PIN de seis dígitos.
        </p>
        <fieldset className="mt-5">
          <legend className="rotulo mb-2 text-marca-texto">Personal</legend>
          <div className="flex flex-wrap gap-2">
            {personas?.map(({ id, nombre }) => (
              <button
                key={id}
                type="button"
                aria-pressed={persona === id}
                disabled={ocupado}
                onClick={() => {
                  elegir(id);
                  setDigitos('');
                  setAviso('');
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-linea bg-fondo px-3 py-1 text-apoyo font-semibold aria-pressed:border-marca aria-pressed:bg-marca aria-pressed:text-sobre-marca"
              >
                <span
                  aria-hidden="true"
                  className="grid size-6 place-items-center rounded-full border border-current font-display"
                >
                  {inicial(nombre)}
                </span>
                {nombre}
              </button>
            ))}
          </div>
          {!personas && !aviso && (
            <p role="status" className="text-apoyo text-tinta-suave">
              Cargando personal…
            </p>
          )}
          {personas?.length === 0 && (
            <p className="text-apoyo text-tinta-suave">Por ahora no hay personal activo.</p>
          )}
        </fieldset>

        <div role="status" className="mt-5 text-center">
          <span className="sr-only">{digitos.length} de 6 dígitos</span>
          <span aria-hidden="true" className="flex justify-center gap-3">
            {[0, 1, 2, 3, 4, 5].map((indice) => (
              <span
                key={indice}
                className={`size-3 rounded-full border ${indice < digitos.length ? 'border-marca bg-marca' : 'border-tinta-suave bg-fondo'}`}
              />
            ))}
          </span>
        </div>

        <fieldset
          className="mx-auto mt-5 grid w-fit grid-cols-3 gap-2 sm:gap-3"
          disabled={!persona || ocupado}
        >
          <legend className="sr-only">Teclado del PIN</legend>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Limpiar', '0', 'Borrar'].map((tecla) => (
            <button
              key={tecla}
              type="button"
              aria-label={tecla}
              onClick={() => {
                void pulsar(tecla);
              }}
              className={`grid size-16 place-items-center rounded-2xl border border-linea bg-fondo text-tinta transition-colors hover:border-marca hover:text-marca-texto disabled:opacity-45 ${/^\d$/.test(tecla) ? 'font-display text-3xl tabular-nums' : 'text-nota font-semibold'}`}
            >
              {tecla}
            </button>
          ))}
        </fieldset>

        <div
          className="mt-4 min-h-6 text-center text-apoyo font-semibold text-marca-texto"
          role="status"
        >
          {ocupado ? 'Comprobando el PIN…' : aviso}
        </div>
        {aviso && !personas && (
          <button
            type="button"
            className={`${botonSimple} mx-auto mt-2 flex`}
            onClick={() => {
              setAviso('');
              setReintento((valor) => valor + 1);
            }}
          >
            Reintentar
          </button>
        )}
      </section>
    </main>
  );
}
