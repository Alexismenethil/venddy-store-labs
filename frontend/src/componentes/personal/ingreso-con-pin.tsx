'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { guardar, leerGuardado } from '@/componentes/pedido/almacenamiento';
import { ErrorDeLaApi, listarAcceso, type PersonaParaIngreso } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { rutaDeCartaDelNegocio } from '@/lib/subdominio';
import { botonSimple, panel } from './estilos';
import { SelectorDePersona } from './selector-de-persona';
import { useSesionDelPersonal } from './sesion-del-personal';

export function IngresoConPin({ nombre }: { nombre: string }) {
  const { subdominio, entrar } = useSesionDelPersonal();
  const claveDeLaUltima = `venddy:personal:${subdominio}`;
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
        if (!activo) return;
        setPersonas(lista);
        const ultima = leerGuardado<string | null>('localStorage', claveDeLaUltima, null);
        if (lista.some(({ id }) => id === ultima)) elegir(ultima);
      })
      .catch(() => {
        if (activo) setAviso('No pudimos cargar el personal. Comprueba tu conexión.');
      });
    return () => {
      activo = false;
    };
  }, [subdominio, reintento, claveDeLaUltima]);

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
      guardar('localStorage', claveDeLaUltima, persona);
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
    if (evento.target instanceof HTMLInputElement) return;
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
          href={rutaDeCartaDelNegocio(subdominio)}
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
          Elige tu nombre y marca tu PIN de seis dígitos.
        </p>
        <div className="mt-6">
          {personas && personas.length > 0 && (
            <SelectorDePersona
              personas={personas}
              elegida={persona}
              deshabilitado={ocupado}
              alElegir={(id) => {
                elegir(id);
                setDigitos('');
                setAviso('');
              }}
            />
          )}
          {!personas && !aviso && (
            <p
              role="status"
              className="h-16 animate-pulse rounded-[1.25rem] bg-tinta/5 px-4 py-5 text-apoyo text-tinta-suave"
            >
              Cargando personal…
            </p>
          )}
          {personas?.length === 0 && (
            <p className="text-apoyo text-tinta-suave">Por ahora no hay personal activo.</p>
          )}
        </div>

        <div role="status" className="mt-7 text-center">
          <span className="sr-only">{digitos.length} de 6 dígitos</span>
          <span aria-hidden="true" className="flex justify-center gap-3.5">
            {[0, 1, 2, 3, 4, 5].map((indice) => (
              <span
                key={indice}
                className={unirClases(
                  'size-3.5 rounded-full border-2 transition-[background-color,border-color,scale] duration-200 ease-liquido',
                  indice < digitos.length
                    ? 'scale-110 border-marca bg-marca'
                    : 'border-linea bg-superficie',
                )}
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
              className={unirClases(
                'grid h-15 w-[4.75rem] place-items-center rounded-[1.15rem] text-tinta transition-[background-color,scale,box-shadow] duration-200 ease-liquido active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-acento sm:h-16 sm:w-20',
                /^\d$/.test(tecla)
                  ? 'bg-fondo font-display text-3xl tabular-nums shadow-suave ring-1 ring-linea hover:bg-superficie hover:shadow-media'
                  : 'text-nota font-semibold text-tinta-suave hover:bg-tinta/5',
              )}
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
