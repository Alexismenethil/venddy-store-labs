'use client';

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { type CupoDeIa, textoDelCupo } from '@/componentes/asistente/cupo-de-ia';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import { fechaDeHoy, moverDias } from '@/componentes/reportes/fechas';
import { IconoChispa } from '@/componentes/ui/iconos';
import {
  consultarLectura,
  type LecturaConCupo,
  leerVentas,
  preguntarAlAsistente,
} from '@/lib/api-de-reportes';
import './asistente.css';

interface Mensaje {
  id: number;
  de: 'persona' | 'asistente';
  texto?: string;
  lectura?: LecturaConCupo['lectura'];
  error?: boolean;
}

const FRECUENTES = [
  { texto: 'Lee mis ventas de esta semana', dias: 7, lectura: true },
  { texto: '¿Qué producto vendí más este mes?', dias: 30, lectura: false },
  { texto: '¿A qué hora vendo más?', dias: 30, lectura: false },
  { texto: '¿Cómo voy frente a la semana pasada?', dias: 7, lectura: false },
];

interface ReconocimientoDeVoz {
  lang: string;
  interimResults: boolean;
  onresult: ((evento: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VozDelNavegador = new () => ReconocimientoDeVoz;

function vozDelNavegador() {
  const ventana = window as unknown as {
    SpeechRecognition?: VozDelNavegador;
    webkitSpeechRecognition?: VozDelNavegador;
  };
  return ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition;
}

export function AsistenteDelPanel({ persona }: { persona: string }) {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [cupo, setCupo] = useState<CupoDeIa | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [escrito, setEscrito] = useState('');
  const [pensando, setPensando] = useState(false);
  const [escuchando, setEscuchando] = useState(false);
  const voz = useRef<ReconocimientoDeVoz | null>(null);
  const contador = useRef(0);
  const campo = useRef<HTMLInputElement>(null);
  const final = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let visible = true;
    async function consultar() {
      try {
        const estado = await ejecutar((token) => consultarLectura(subdominio, token));
        if (visible && estado.disponible) setCupo(estado.cupo);
      } catch {
        if (visible) setCupo(null);
      }
    }
    void consultar();
    return () => {
      visible = false;
    };
  }, [ejecutar, subdominio]);

  useEffect(() => {
    if (abierto) campo.current?.focus();
  }, [abierto]);

  useEffect(() => {
    if (mensajes.length || pensando) final.current?.scrollIntoView?.({ block: 'end' });
  }, [mensajes, pensando]);

  if (!cupo) return null;
  const agotado = cupo.quedan === 0;
  const nombre = persona.trim().split(/\s+/)[0] ?? persona;
  const Voz = vozDelNavegador();

  function agregar(mensaje: Omit<Mensaje, 'id'>) {
    contador.current += 1;
    const id = contador.current;
    setMensajes((actuales) => [...actuales, { ...mensaje, id }]);
  }

  async function preguntar(texto: string, dias = 30, lectura = false) {
    const pregunta = texto.trim();
    if (!pregunta || pensando) return;
    const hasta = fechaDeHoy();
    const periodo = { desde: moverDias(hasta, 1 - dias), hasta };
    agregar({ de: 'persona', texto: pregunta });
    setEscrito('');
    setPensando(true);
    try {
      if (lectura) {
        const resultado = await ejecutar((token) => leerVentas(subdominio, token, periodo));
        agregar({ de: 'asistente', lectura: resultado.lectura });
        setCupo(resultado.cupo);
      } else {
        const resultado = await ejecutar((token) =>
          preguntarAlAsistente(subdominio, token, { ...periodo, pregunta }),
        );
        agregar({ de: 'asistente', texto: resultado.respuesta });
        setCupo(resultado.cupo);
      }
    } catch (error) {
      agregar({ de: 'asistente', texto: mensajeDelPersonal(error), error: true });
    } finally {
      setPensando(false);
    }
  }

  function dictar() {
    if (escuchando) {
      voz.current?.stop();
      return;
    }
    if (!Voz) return;
    const reconocimiento = new Voz();
    let dictado = '';
    reconocimiento.lang = 'es-PE';
    reconocimiento.interimResults = true;
    reconocimiento.onresult = ({ results }) => {
      dictado = Array.from(results, (resultado) => resultado[0]?.transcript ?? '').join('');
      setEscrito(dictado);
    };
    reconocimiento.onerror = () => setEscuchando(false);
    reconocimiento.onend = () => {
      setEscuchando(false);
      if (dictado.trim()) void preguntar(dictado);
    };
    voz.current = reconocimiento;
    setEscuchando(true);
    reconocimiento.start();
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void preguntar(escrito);
  }

  function cerrarConEscape(evento: KeyboardEvent<HTMLElement>) {
    if (evento.key === 'Escape') setAbierto(false);
  }

  return (
    <>
      {abierto && (
        <section
          id="asistente-del-panel"
          role="dialog"
          aria-labelledby="titulo-asistente"
          onKeyDown={cerrarConEscape}
          className="asistente-panel fixed inset-x-3 bottom-[10rem] z-40 flex max-h-[calc(100dvh-13rem)] flex-col overflow-hidden rounded-[1.75rem] border border-linea bg-superficie text-tinta shadow-media lg:inset-x-auto lg:right-8 lg:bottom-28 lg:max-h-[min(40rem,calc(100dvh-9rem))] lg:w-[25rem]"
        >
          <header className="flex items-center gap-3 px-5 pt-5 pb-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-marca/10 text-marca-texto">
              <IconoChispa className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 id="titulo-asistente" className="font-display text-xl leading-tight">
                Tu asistente
              </h2>
              <p className="text-nota text-tinta-suave">{textoDelCupo(cupo)}</p>
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5" aria-live="polite">
            {mensajes.length === 0 ? (
              <>
                <p className="font-display text-[1.7rem] leading-[1.12]">
                  Hola, {nombre}.{' '}
                  <span className="text-tinta-suave">¿Qué quieres saber de tu negocio?</span>
                </p>
                <h3 className="mt-7 mb-2.5 text-[0.7rem] font-semibold tracking-[0.16em] text-tinta-suave uppercase">
                  Preguntas frecuentes
                </h3>
                <ul className="overflow-hidden rounded-3xl border border-linea">
                  {FRECUENTES.map((frecuente) => (
                    <li key={frecuente.texto} className="border-b border-linea last:border-b-0">
                      <button
                        type="button"
                        disabled={agotado}
                        onClick={() => {
                          void preguntar(frecuente.texto, frecuente.dias, frecuente.lectura);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-apoyo transition-colors hover:bg-fondo disabled:opacity-50"
                      >
                        {frecuente.texto}
                        <span aria-hidden="true" className="text-tinta-suave">
                          →
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <ol className="grid gap-3">
                {mensajes.map((mensaje) => (
                  <li
                    key={mensaje.id}
                    className={mensaje.de === 'persona' ? 'flex justify-end' : 'flex'}
                  >
                    <Burbuja mensaje={mensaje} />
                  </li>
                ))}
                {pensando && (
                  <li className="flex">
                    <span
                      role="status"
                      aria-label="El asistente está pensando"
                      className="asistente-pensando flex gap-1 rounded-[1.25rem] rounded-bl-md bg-fondo px-4 py-3.5"
                    >
                      <span className="size-1.5 rounded-full bg-tinta-suave" />
                      <span className="size-1.5 rounded-full bg-tinta-suave" />
                      <span className="size-1.5 rounded-full bg-tinta-suave" />
                    </span>
                  </li>
                )}
              </ol>
            )}
            <div ref={final} />
          </div>
          <form onSubmit={enviar} className="flex items-center gap-2 border-t border-linea p-3">
            <label htmlFor="pregunta-al-asistente" className="sr-only">
              Pregúntale a tu asistente
            </label>
            <input
              id="pregunta-al-asistente"
              ref={campo}
              value={escrito}
              onChange={(evento) => setEscrito(evento.target.value)}
              maxLength={300}
              autoComplete="off"
              disabled={agotado}
              placeholder={escuchando ? 'Te escucho…' : 'Pregunta por tus ventas…'}
              className="min-w-0 flex-1 rounded-full border border-linea bg-fondo px-4 py-3 text-apoyo outline-none transition-colors placeholder:text-tinta-suave focus:border-marca"
            />
            {Voz && (
              <button
                type="button"
                aria-label={escuchando ? 'Dejar de escuchar' : 'Preguntar por voz'}
                aria-pressed={escuchando}
                disabled={(pensando || agotado) && !escuchando}
                onClick={dictar}
                className={`grid size-11 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-35 ${escuchando ? 'asistente-escuchando border-marca bg-marca/15 text-marca-texto' : 'border-linea text-tinta-suave hover:text-tinta'}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-5"
                >
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
            )}
            <button
              type="submit"
              aria-label="Enviar pregunta"
              disabled={!escrito.trim() || pensando || agotado}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-marca text-sobre-marca transition-opacity disabled:opacity-35"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        aria-label={abierto ? 'Cerrar el asistente' : 'Abrir el asistente'}
        aria-expanded={abierto}
        aria-controls="asistente-del-panel"
        onClick={() => setAbierto(!abierto)}
        className="fixed right-4 bottom-[5.75rem] z-40 grid size-14 place-items-center rounded-full bg-marca text-sobre-marca shadow-media transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marca lg:right-8 lg:bottom-8"
      >
        {abierto ? (
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="size-6"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        ) : (
          <IconoChispa className="size-6" />
        )}
      </button>
    </>
  );
}

function Burbuja({ mensaje }: { mensaje: Mensaje }) {
  if (mensaje.de === 'persona') {
    return (
      <p className="max-w-[85%] rounded-[1.25rem] rounded-br-md bg-marca px-4 py-2.5 text-apoyo text-sobre-marca">
        {mensaje.texto}
      </p>
    );
  }
  const { lectura } = mensaje;
  if (lectura) {
    return (
      <div className="max-w-[94%] rounded-[1.25rem] rounded-bl-md bg-fondo px-4 py-3.5">
        <p className="font-display text-lg leading-snug">{lectura.titular}</p>
        <ul className="mt-2 grid list-disc gap-1 pl-5 text-apoyo marker:text-marca">
          {lectura.hallazgos.map((hallazgo) => (
            <li key={hallazgo}>{hallazgo}</li>
          ))}
        </ul>
        <p className="mt-2.5 text-apoyo">
          <strong className="font-semibold">Sugerencia:</strong> {lectura.sugerencia}
        </p>
      </div>
    );
  }
  return (
    <p
      className={`max-w-[94%] rounded-[1.25rem] rounded-bl-md bg-fondo px-4 py-2.5 text-apoyo ${mensaje.error ? 'text-marca-texto' : ''}`}
    >
      {mensaje.texto}
    </p>
  );
}
