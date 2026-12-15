'use client';

import { type ComponentProps, type FormEvent, useEffect, useState } from 'react';
import { type CupoDeIa, textoDelCupo } from '@/componentes/asistente/cupo-de-ia';
import { BotonDeGoogle } from '@/componentes/cuenta/boton-de-google';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { DatosParaElDueno } from '@/componentes/plataforma/alta-de-negocio';
import { urlDelPanel } from '@/componentes/portada/ingreso-al-negocio';
import { IconoCheck, IconoIrA } from '@/componentes/ui/iconos';
import { ErrorDeLaApi } from '@/lib/api';
import {
  consultarAltaPropia,
  datosDeLaCredencial,
  type EstadoDeAltaPropia,
  proponerNegocioPropio,
} from '@/lib/api-de-altas';
import { credencialDePrueba } from '@/lib/api-de-clientes';
import {
  type AccesoDePlataforma,
  consultarAccesoDePlataforma,
  type NegocioCreado,
  type PropuestaDeNegocio,
} from '@/lib/api-de-plataforma';
import { EsperaDelAlta } from './espera-del-alta';
import { RevisionDelAlta } from './revision-del-alta';
import './alta.css';

const CORREO_DE_PRUEBA = 'sofia@venddy.test';
const NOMBRE_DE_PRUEBA = 'Sofía Rojas';
const ESPERA_DEL_ACCESO_MS = 90_000;
const PAUSA_DEL_ACCESO_MS = 3_000;

type Paso =
  | { fase: 'ingreso' }
  | { fase: 'consultando' }
  | { fase: 'describir'; disponible: boolean; cupo: CupoDeIa }
  | { fase: 'revisar'; propuesta?: PropuestaDeNegocio; disponible: boolean; cupo: CupoDeIa }
  | { fase: 'registrado'; negocio: NonNullable<EstadoDeAltaPropia['negocio']> }
  | { fase: 'listo'; alta: NegocioCreado; pin: string };

function BotonGrande({ children, ...props }: ComponentProps<'button'>) {
  return (
    <button className="portada-boton" {...props}>
      {children}
      <span className="portada-boton-flecha">
        <IconoIrA className="size-4" />
      </span>
    </button>
  );
}

function Ingreso({ alEntrar }: { alEntrar: (credencial: string) => void }) {
  const [acceso, setAcceso] = useState<AccesoDePlataforma | null>();
  const [inicioDelReintento, setInicioDelReintento] = useState<number>();

  useEffect(() => {
    let visible = true;
    let reintento: ReturnType<typeof setTimeout> | undefined;
    const limite = (inicioDelReintento ?? Date.now()) + ESPERA_DEL_ACCESO_MS;

    async function consultarAcceso() {
      try {
        const respuesta = await consultarAccesoDePlataforma();
        if (visible) setAcceso(respuesta);
      } catch (error) {
        if (!visible) return;
        const rechazoDeLaApi = error instanceof ErrorDeLaApi && error.estado < 500;
        if (rechazoDeLaApi || Date.now() + PAUSA_DEL_ACCESO_MS >= limite) {
          setAcceso(null);
          return;
        }
        reintento = setTimeout(() => void consultarAcceso(), PAUSA_DEL_ACCESO_MS);
      }
    }

    void consultarAcceso();
    return () => {
      visible = false;
      clearTimeout(reintento);
    };
  }, [inicioDelReintento]);

  if (acceso === undefined)
    return (
      <EsperaDelAlta
        titulo="Preparando el acceso…"
        detalle="Si el servidor se está iniciando, puede tardar cerca de un minuto."
      />
    );
  if (!acceso?.proveedor) {
    return (
      <div className="grid justify-items-center gap-4">
        <p role="alert" className="alta-aviso">
          {acceso === null
            ? 'No pudimos conectar con el registro.'
            : 'El registro no está disponible por ahora.'}
        </p>
        <BotonGrande
          type="button"
          onClick={() => {
            setAcceso(undefined);
            setInicioDelReintento(Date.now());
          }}
        >
          Reintentar
        </BotonGrande>
      </div>
    );
  }
  return acceso.proveedor === 'google' ? (
    <div className="alta-google w-full">
      <BotonDeGoogle
        clienteId={acceso.clienteId}
        alRecibir={alEntrar}
        mientrasCarga={
          <EsperaDelAlta
            titulo="Conectando con Google…"
            detalle="Enseguida podrás elegir tu cuenta."
          />
        }
      />
    </div>
  ) : (
    <BotonGrande
      type="button"
      onClick={() => alEntrar(credencialDePrueba(CORREO_DE_PRUEBA, NOMBRE_DE_PRUEBA))}
    >
      Continuar como {NOMBRE_DE_PRUEBA}
    </BotonGrande>
  );
}

function Describir({
  credencial,
  disponible,
  cupo,
  alProponer,
  alSeguir,
  alSalir,
}: {
  credencial: string;
  disponible: boolean;
  cupo: CupoDeIa;
  alProponer: (propuesta: PropuestaDeNegocio, cupo: CupoDeIa) => void;
  alSeguir: () => void;
  alSalir: () => void;
}) {
  const [descripcion, setDescripcion] = useState(
    () => new URLSearchParams(window.location.search).get('idea')?.slice(0, 500) ?? '',
  );
  const [pendiente, setPendiente] = useState(false);
  const [aviso, setAviso] = useState('');

  async function proponer(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (pendiente) return;
    if (!disponible) return alSeguir();
    const texto = descripcion.trim();
    if (texto.length < 10) {
      setAviso('Cuéntanos un poco más: al menos 10 caracteres.');
      return;
    }
    setPendiente(true);
    setAviso('');
    try {
      const { propuesta, cupo } = await proponerNegocioPropio(credencial, texto);
      alProponer(propuesta, cupo);
    } catch (error) {
      if (error instanceof ErrorDeLaApi && error.estado === 401) return alSalir();
      setAviso(mensajeDelPersonal(error));
      setPendiente(false);
    }
  }

  return (
    <form
      onSubmit={(evento) => void proponer(evento)}
      className="alta-entrada mx-auto grid w-full max-w-2xl justify-items-center gap-8 text-center"
    >
      <div>
        <h1 className="alta-titulo">
          ¿Cómo es <em>tu negocio?</em>
        </h1>
        <p className="alta-texto mt-4">
          {disponible
            ? 'Qué vendes, dónde estás y cómo quieres que se sienta. La IA propone el resto.'
            : 'La IA no está disponible ahora. Completa los datos y arma tu carta en el panel.'}
        </p>
      </div>
      {disponible && (
        <label className="alta-descripcion w-full text-left">
          <span className="alta-etiqueta">Describe tu negocio</span>
          <textarea
            className="alta-idea"
            value={descripcion}
            maxLength={500}
            disabled={pendiente}
            placeholder="Una cafetería de especialidad en Barranco, con postres caseros y sánguches."
            onChange={(evento) => {
              setDescripcion(evento.target.value);
              setAviso('');
            }}
          />
          <span className="alta-nota justify-self-end tabular-nums" aria-hidden="true">
            {descripcion.length}/500
          </span>
        </label>
      )}
      {aviso && (
        <p role="alert" className="alta-aviso">
          {aviso}
        </p>
      )}
      {pendiente ? (
        <div className="alta-panel">
          <EsperaDelAlta
            titulo="La IA está armando tu carta…"
            detalle="Está preparando un nombre, una paleta de colores y una primera carta para que las revises."
          />
        </div>
      ) : (
        <div className="grid justify-items-center gap-4">
          <BotonGrande type="submit" disabled={disponible && cupo.quedan === 0}>
            {disponible ? 'Proponer con IA' : 'Continuar'}
          </BotonGrande>
          {disponible && <p className="alta-nota">{textoDelCupo(cupo)}</p>}
        </div>
      )}
    </form>
  );
}

function AbrirPanel({ subdominio }: { subdominio: string }) {
  return (
    <a href={urlDelPanel(subdominio, window.location)} className="portada-boton">
      Abrir mi panel
      <span className="portada-boton-flecha">
        <IconoIrA className="size-4" />
      </span>
    </a>
  );
}

export function CreaTuNegocio() {
  const [credencial, setCredencial] = useState('');
  const [paso, setPaso] = useState<Paso>({ fase: 'ingreso' });
  const [aviso, setAviso] = useState('');

  async function entrar(nueva: string) {
    setCredencial(nueva);
    setAviso('');
    setPaso({ fase: 'consultando' });
    try {
      const { disponible, cupo, negocio } = await consultarAltaPropia(nueva);
      setPaso(negocio ? { fase: 'registrado', negocio } : { fase: 'describir', disponible, cupo });
    } catch (error) {
      setAviso(mensajeDelPersonal(error));
      setPaso({ fase: 'ingreso' });
    }
  }

  function salir() {
    setAviso('Tu acceso con Google venció. Vuelve a ingresar.');
    setPaso({ fase: 'ingreso' });
  }

  switch (paso.fase) {
    case 'ingreso':
    case 'consultando':
      return (
        <section className="alta-entrada mx-auto grid w-full max-w-2xl justify-items-center gap-8 text-center sm:gap-10">
          <div>
            <h1 className="alta-titulo">
              Crea tu negocio <em>con IA</em>
            </h1>
            <p className="alta-texto mx-auto mt-5 max-w-lg">
              Cuéntanos qué vendes. La IA te propone un nombre, colores y una primera carta que
              puedes ajustar.
            </p>
          </div>
          <div className="alta-panel grid justify-items-center gap-4">
            {paso.fase === 'consultando' ? (
              <EsperaDelAlta
                titulo="Revisando tu cuenta…"
                detalle="Estamos comprobando si ya tienes un negocio en Venddy."
              />
            ) : (
              <Ingreso alEntrar={(nueva) => void entrar(nueva)} />
            )}
            <p className="alta-nota max-w-xs">
              Tu cuenta de Google asegura que solo tú administres tu negocio.
            </p>
          </div>
          {aviso && (
            <p role="alert" className="alta-aviso">
              {aviso}
            </p>
          )}
        </section>
      );
    case 'describir':
      return (
        <Describir
          credencial={credencial}
          disponible={paso.disponible}
          cupo={paso.cupo}
          alProponer={(propuesta, cupo) =>
            setPaso({ fase: 'revisar', propuesta, disponible: paso.disponible, cupo })
          }
          alSeguir={() => setPaso({ ...paso, fase: 'revisar' })}
          alSalir={salir}
        />
      );
    case 'revisar':
      return (
        <RevisionDelAlta
          credencial={credencial}
          propuesta={paso.propuesta}
          dueno={datosDeLaCredencial(credencial).nombre}
          alCrear={(alta, pin) => setPaso({ fase: 'listo', alta, pin })}
          alVolver={() =>
            setPaso({ fase: 'describir', disponible: paso.disponible, cupo: paso.cupo })
          }
        />
      );
    case 'registrado':
      return (
        <section className="alta-entrada mx-auto grid w-full max-w-2xl justify-items-center gap-8 text-center">
          <h1 className="alta-titulo">
            Ya tienes <em>{paso.negocio.nombre}</em>
          </h1>
          <p className="alta-texto">Cada cuenta de Google administra un negocio en Venddy.</p>
          <AbrirPanel subdominio={paso.negocio.subdominio} />
        </section>
      );
    case 'listo':
      return (
        <section className="alta-entrada mx-auto grid w-full max-w-xl justify-items-center gap-8 text-center">
          <span className="alta-confirmacion" aria-hidden="true">
            <IconoCheck className="size-7" />
          </span>
          <div>
            <h1 className="alta-titulo">
              <em>{paso.alta.negocio.nombre}</em> ya está en Venddy
            </h1>
            <p className="alta-texto mt-4">Guarda estos datos para entrar a tu panel.</p>
          </div>
          <div className="alta-tarjeta w-full bg-superficie text-left text-tinta">
            <DatosParaElDueno
              alta={paso.alta}
              pin={paso.pin}
              nota="El PIN no se vuelve a mostrar. Puedes cambiarlo en Personal."
            />
          </div>
          <AbrirPanel subdominio={paso.alta.negocio.subdominio} />
        </section>
      );
  }
}
