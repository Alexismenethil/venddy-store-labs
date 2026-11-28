'use client';

import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  startTransition,
  useId,
  useState,
  useTransition,
} from 'react';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import { FUENTES_DEL_TEMA } from '@/componentes/tema/variables-del-tema';
import type {
  EstiloDeFondo,
  FormaDeFoto,
  IdDePaleta,
  IdDeTipografia,
  Paleta,
  PreferenciasDeTema,
  ResultadoDelTema,
} from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { FOTO_DE_FONDO_DE_EJEMPLO, SECCIONES_DE_EJEMPLO } from './ejemplos';
import { MuestraDeCarta } from './muestra-de-carta';
import { NOMBRES_DE_ROL } from './roles';

export type Previsualizar = (preferencias: PreferenciasDeTema) => Promise<ResultadoDelTema>;

interface Formulario {
  paleta: IdDePaleta;
  colores: { fondo: string; marca: string; acento: string };
  tipografia: IdDeTipografia;
  formaDeFoto: FormaDeFoto;
  estiloDeFondo: EstiloDeFondo;
}

const COLORES: [keyof Formulario['colores'], string][] = [
  ['fondo', 'Color de fondo'],
  ['marca', 'Color de marca'],
  ['acento', 'Color de acento'],
];

const TIPOGRAFIAS: [IdDeTipografia, string][] = [
  ['editorial', 'Editorial'],
  ['moderna', 'Moderna'],
  ['clasica', 'Clásica'],
  ['redonda', 'Redonda'],
];

const FORMAS_DE_FOTO: [FormaDeFoto, string][] = [
  ['arco', 'Arco'],
  ['redondeada', 'Redondeada'],
  ['recta', 'Recta'],
];

const ESTILOS_DE_FONDO: [EstiloDeFondo, string][] = [
  ['liso', 'Liso'],
  ['papel', 'Papel'],
  ['foto', 'Foto'],
];

interface Props {
  paletas: Paleta[];
  inicial: Paleta;
  previsualizar: Previsualizar;
}

export function Personalizador({ paletas, inicial, previsualizar }: Props) {
  const id = useId();
  const [formulario, setFormulario] = useState<Formulario>(() => ({
    paleta: inicial.id,
    colores: coloresDe(inicial),
    tipografia: inicial.tema.tipografia.id,
    formaDeFoto: inicial.tema.formaDeFoto,
    estiloDeFondo: inicial.tema.estiloDeFondo,
  }));
  const [resultado, setResultado] = useState<ResultadoDelTema>({ tema: inicial.tema, ajustes: [] });
  const [fallo, setFallo] = useState(false);
  const [calculando, iniciar] = useTransition();

  const cambiar = (cambios: Partial<Formulario>) =>
    setFormulario((actual) => ({ ...actual, ...cambios }));

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    iniciar(async () => {
      try {
        const nuevo = await previsualizar(formulario);
        startTransition(() => {
          setResultado(nuevo);
          setFallo(false);
        });
      } catch {
        startTransition(() => setFallo(true));
      }
    });
  }

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="mx-auto max-w-6xl px-6 py-16 sm:px-10 lg:py-24"
    >
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marca-texto">
          Personaliza
        </p>
        <h2 id={`${id}-titulo`} className="mt-3 font-display text-4xl text-balance sm:text-5xl">
          Prueba los colores de tu negocio
        </h2>
        <p className="mt-4 text-lg text-tinta-suave">
          Elige una paleta base y cambia el fondo, la marca o el acento. Si un color no alcanza el
          contraste, Venddy lo ajusta y te explica por qué.
        </p>
      </header>

      <div className="mt-12 grid gap-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
        <form onSubmit={enviar} className="grid gap-8 lg:sticky lg:top-8">
          <Grupo leyenda="Paleta base">
            {paletas.map((paleta) => (
              <Opcion
                key={paleta.id}
                grupo={`${id}-paleta`}
                elegida={formulario.paleta === paleta.id}
                onElegir={() => cambiar({ paleta: paleta.id, colores: coloresDe(paleta) })}
              >
                <span aria-hidden="true" className="flex -space-x-1.5">
                  {Object.values(coloresDe(paleta)).map((color) => (
                    <Muestra key={color} color={color} />
                  ))}
                </span>
                {paleta.nombre}
              </Opcion>
            ))}
          </Grupo>

          <Grupo leyenda="Colores" columna>
            {COLORES.map(([rol, etiqueta]) => (
              <div key={rol} className="flex items-center gap-3">
                <input
                  id={`${id}-${rol}`}
                  type="color"
                  value={formulario.colores[rol].toLowerCase()}
                  onChange={(evento) =>
                    cambiar({
                      colores: { ...formulario.colores, [rol]: evento.target.value.toUpperCase() },
                    })
                  }
                  className="h-11 w-14 cursor-pointer rounded-lg border border-linea bg-superficie p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
                />
                <label htmlFor={`${id}-${rol}`} className="text-sm font-medium">
                  {etiqueta}
                </label>
                <span className="ml-auto text-sm tabular-nums text-tinta-suave">
                  {formulario.colores[rol]}
                </span>
              </div>
            ))}
          </Grupo>

          <Grupo leyenda="Tipografía">
            {TIPOGRAFIAS.map(([tipografia, nombre]) => (
              <Opcion
                key={tipografia}
                grupo={`${id}-tipografia`}
                elegida={formulario.tipografia === tipografia}
                onElegir={() => cambiar({ tipografia })}
                style={{ fontFamily: FUENTES_DEL_TEMA[tipografia].display }}
              >
                {nombre}
              </Opcion>
            ))}
          </Grupo>

          <Grupo leyenda="Forma de foto">
            {FORMAS_DE_FOTO.map(([formaDeFoto, nombre]) => (
              <Opcion
                key={formaDeFoto}
                grupo={`${id}-forma`}
                elegida={formulario.formaDeFoto === formaDeFoto}
                onElegir={() => cambiar({ formaDeFoto })}
              >
                {nombre}
              </Opcion>
            ))}
          </Grupo>

          <Grupo leyenda="Estilo del fondo">
            {ESTILOS_DE_FONDO.map(([estiloDeFondo, nombre]) => (
              <Opcion
                key={estiloDeFondo}
                grupo={`${id}-fondo`}
                elegida={formulario.estiloDeFondo === estiloDeFondo}
                onElegir={() => cambiar({ estiloDeFondo })}
              >
                {nombre}
              </Opcion>
            ))}
          </Grupo>

          <button
            type="submit"
            disabled={calculando}
            className="min-h-12 rounded-full bg-marca px-6 font-semibold text-sobre-marca focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:cursor-wait"
          >
            {calculando ? 'Calculando…' : 'Previsualizar'}
          </button>
          {fallo && (
            <p role="alert" className="text-sm">
              No pudimos previsualizar el tema. Revisa que la API esté en marcha e inténtalo otra
              vez.
            </p>
          )}
        </form>

        <div className="grid gap-8">
          <section aria-label="Vista previa" aria-busy={calculando}>
            <TemaDeCarta
              tema={resultado.tema}
              fotoDeFondo={FOTO_DE_FONDO_DE_EJEMPLO}
              className="overflow-hidden rounded-3xl border border-linea p-6 sm:p-8"
            >
              <MuestraDeCarta secciones={SECCIONES_DE_EJEMPLO} />
            </TemaDeCarta>
          </section>

          <section aria-labelledby={`${id}-ajustes`}>
            <h3 id={`${id}-ajustes`} className="font-display text-2xl">
              Ajustes del sistema
            </h3>
            {resultado.ajustes.length > 0 ? (
              <ul aria-labelledby={`${id}-ajustes`} className="mt-4 grid gap-3">
                {resultado.ajustes.map((ajuste) => (
                  <li
                    key={ajuste.color}
                    className="grid gap-1 rounded-2xl border border-linea bg-superficie p-4"
                  >
                    <p className="font-semibold">{NOMBRES_DE_ROL[ajuste.color]}</p>
                    <p className="flex flex-wrap items-center gap-2 text-sm tabular-nums">
                      <Muestra color={ajuste.original} />
                      <span>{ajuste.original}</span>
                      <span aria-hidden="true">→</span>
                      <span className="sr-only">cambia a</span>
                      <Muestra color={ajuste.final} />
                      <span>{ajuste.final}</span>
                    </p>
                    <p className="text-sm text-tinta-suave">{ajuste.motivo}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-tinta-suave">
                Sin ajustes: los colores elegidos ya cumplen el contraste.
              </p>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}

function coloresDe({ tema }: Paleta): Formulario['colores'] {
  return { fondo: tema.colores.fondo, marca: tema.colores.marca, acento: tema.colores.acento };
}

function Grupo({
  leyenda,
  columna = false,
  children,
}: {
  leyenda: string;
  columna?: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-tinta-suave">
        {leyenda}
      </legend>
      <div className={unirClases('flex gap-2', columna ? 'flex-col' : 'flex-wrap')}>{children}</div>
    </fieldset>
  );
}

function Opcion({
  grupo,
  elegida,
  onElegir,
  style,
  children,
}: {
  grupo: string;
  elegida: boolean;
  onElegir: () => void;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <label
      style={style}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-linea px-4 text-sm font-medium transition-colors hover:border-tinta-suave has-checked:border-marca has-checked:bg-marca has-checked:text-sobre-marca has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acento"
    >
      <input type="radio" name={grupo} checked={elegida} onChange={onElegir} className="sr-only" />
      {children}
    </label>
  );
}

function Muestra({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-5 shrink-0 rounded-full border border-linea"
      style={{ backgroundColor: color }}
    />
  );
}
