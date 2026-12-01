'use client';

import {
  type FormEvent,
  type ReactNode,
  startTransition,
  useEffect,
  useId,
  useState,
  useTransition,
} from 'react';
import { FOTO_DE_FONDO_DE_EJEMPLO, SECCIONES_DE_EJEMPLO } from '@/app/guia-visual/ejemplos';
import { MuestraDeCarta } from '@/app/guia-visual/muestra-de-carta';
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
import { AjustesDelTema } from './ajustes-del-tema';
import { Grupo, Muestra, Opcion } from './controles-del-tema';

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
  preferencias?: PreferenciasDeTema;
  guardar?: Previsualizar;
  foto?: string | null;
  campoDeFoto?: ReactNode;
  muestra?: ReactNode;
}

export function Personalizador({
  paletas,
  inicial,
  previsualizar,
  preferencias,
  guardar,
  foto,
  campoDeFoto,
  muestra,
}: Props) {
  const id = useId();
  const [formulario, setFormulario] = useState<Formulario>(() => ({
    paleta: inicial.id,
    colores: { ...coloresDe(inicial), ...preferencias?.colores },
    tipografia: inicial.tema.tipografia.id,
    formaDeFoto: inicial.tema.formaDeFoto,
    estiloDeFondo: inicial.tema.estiloDeFondo,
  }));
  const [resultado, setResultado] = useState<ResultadoDelTema>({ tema: inicial.tema, ajustes: [] });
  const [fallo, setFallo] = useState('');
  const [aviso, setAviso] = useState('');
  const [calculando, iniciar] = useTransition();

  const cambiar = (cambios: Partial<Formulario>) => {
    setAviso('');
    setFormulario((actual) => ({ ...actual, ...cambios }));
  };

  useEffect(() => {
    if (!guardar) return;
    let vigente = true;
    const reloj = setTimeout(() => {
      void previsualizar(formulario)
        .then((nuevo) => {
          if (vigente) setResultado(nuevo);
        })
        .catch(() => {});
    }, 250);
    return () => {
      vigente = false;
      clearTimeout(reloj);
    };
  }, [formulario, guardar, previsualizar]);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    iniciar(async () => {
      try {
        const nuevo = await (guardar ?? previsualizar)(formulario);
        startTransition(() => {
          setResultado(nuevo);
          setFallo('');
          if (guardar) setAviso('Apariencia guardada.');
        });
      } catch (error) {
        startTransition(() =>
          setFallo(
            guardar && error instanceof Error
              ? error.message
              : 'No pudimos previsualizar el tema. Revisa que la API esté en marcha e inténtalo otra vez.',
          ),
        );
      }
    });
  }

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className={guardar ? 'min-w-0' : 'mx-auto max-w-6xl px-6 py-16 sm:px-10 lg:py-24'}
    >
      <header className={guardar ? 'sr-only' : 'max-w-2xl'}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marca-texto">
          Personaliza
        </p>
        <h2 id={`${id}-titulo`} className="mt-3 font-display text-4xl text-balance sm:text-5xl">
          {guardar ? 'Apariencia de la carta' : 'Prueba los colores de tu negocio'}
        </h2>
        <p className="mt-4 text-lg text-tinta-suave">
          Elige una paleta base y cambia el fondo, la marca o el acento. Si un color no alcanza el
          contraste, Venddy lo ajusta y te explica por qué.
        </p>
      </header>

      <div
        className={unirClases(
          guardar ? 'mt-2' : 'mt-12',
          'grid gap-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start',
        )}
      >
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

          {guardar && formulario.estiloDeFondo === 'foto' && campoDeFoto}
          <button
            type="submit"
            disabled={calculando}
            className="min-h-12 rounded-full bg-marca px-6 font-semibold text-sobre-marca focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:cursor-wait"
          >
            {calculando
              ? guardar
                ? 'Guardando…'
                : 'Calculando…'
              : guardar
                ? 'Guardar apariencia'
                : 'Previsualizar'}
          </button>
          {fallo && (
            <p role="alert" className="text-sm">
              {fallo}
            </p>
          )}
          {aviso && (
            <p role="status" className="text-apoyo font-semibold text-marca-texto">
              {aviso}
            </p>
          )}
        </form>

        <div className="grid gap-8">
          <section aria-label="Vista previa" aria-busy={calculando}>
            <TemaDeCarta
              tema={resultado.tema}
              fotoDeFondo={guardar ? (foto ?? undefined) : FOTO_DE_FONDO_DE_EJEMPLO}
              className="overflow-hidden rounded-3xl border border-linea p-6 sm:p-8"
            >
              {muestra ?? <MuestraDeCarta secciones={SECCIONES_DE_EJEMPLO} />}
            </TemaDeCarta>
          </section>

          <AjustesDelTema id={id} ajustes={resultado.ajustes} />
        </div>
      </div>
    </section>
  );
}

function coloresDe({ tema }: Paleta): Formulario['colores'] {
  return { fondo: tema.colores.fondo, marca: tema.colores.marca, acento: tema.colores.acento };
}
