'use client';

import { type FormEvent, useId, useState } from 'react';
import { botonMarca, campo } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { urlDelPanel } from '@/componentes/portada/ingreso-al-negocio';
import { ErrorDeLaApi } from '@/lib/api';
import {
  crearNegocio,
  type NegocioCreado,
  type NegocioDePlataforma,
  type PropuestaDeNegocio,
  type AltaDeNegocio as SolicitudDeAlta,
} from '@/lib/api-de-plataforma';
import { sugerirSubdominio } from '@/lib/subdominio';
import { AsistenteDelAlta } from './asistente-del-alta';
import { useSesionDePlataforma } from './sesion-de-plataforma';

const TIPOS = [
  ['cafeteria', 'Cafetería'],
  ['restaurante', 'Restaurante'],
] as const;
const FORMATO = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const COMBINACIONES_DE_PIN = 1_000_000;
const LIMITE_ALEATORIO = Math.floor(2 ** 32 / COMBINACIONES_DE_PIN) * COMBINACIONES_DE_PIN;
const pinSimple = (pin: string) =>
  /^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin);

export function sugerirPin(): string {
  const aleatorio = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(aleatorio);
    const numero = aleatorio[0] ?? 0;
    if (numero >= LIMITE_ALEATORIO) continue;
    const pin = String(numero % COMBINACIONES_DE_PIN).padStart(6, '0');
    if (!pinSimple(pin)) return pin;
  }
}

type Campo = 'nombre' | 'subdominio' | 'administrador' | 'pin' | 'general';
export type Aviso = { campo: Campo; mensaje: string };

export function revisar(alta: SolicitudDeAlta): Aviso | undefined {
  if (alta.nombre.length < 2)
    return { campo: 'nombre', mensaje: 'Escribe al menos dos caracteres.' };
  if (!FORMATO.test(alta.subdominio)) {
    return {
      campo: 'subdominio',
      mensaje: 'Usa de 3 a 63 letras minúsculas, números o guiones internos.',
    };
  }
  if (!alta.administrador.nombre) {
    return { campo: 'administrador', mensaje: 'Escribe el nombre de la persona administradora.' };
  }
  if (!/^\d{6}$/.test(alta.administrador.pin) || pinSimple(alta.administrador.pin)) {
    return { campo: 'pin', mensaje: 'Elige seis dígitos que no sean iguales ni consecutivos.' };
  }
}

export function avisoDeAlta(error: unknown): Aviso {
  if (error instanceof ErrorDeLaApi) {
    if (error.estado === 409)
      return { campo: 'subdominio', mensaje: 'Ese subdominio ya está en uso.' };
    if (error.problema?.codigo === 'subdominio-reservado') {
      return { campo: 'subdominio', mensaje: 'Ese subdominio está reservado.' };
    }
    if (error.problema?.codigo === 'pin-demasiado-simple') {
      return { campo: 'pin', mensaje: 'Elige seis dígitos que no sean iguales ni consecutivos.' };
    }
  }
  return { campo: 'general', mensaje: mensajeDelPersonal(error) };
}

export function DatosParaElDueno({
  alta,
  pin,
  nota = 'El PIN no se vuelve a mostrar. El dueño puede cambiarlo en Personal.',
}: {
  alta: NegocioCreado;
  pin: string;
  nota?: string;
}) {
  const url = urlDelPanel(alta.negocio.subdominio, window.location);
  const [mensaje, setMensaje] = useState('');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(
        `Panel: ${url}\nAdministrador: ${alta.administrador.nombre}\nPIN: ${pin}`,
      );
      setMensaje('Datos copiados.');
    } catch {
      setMensaje('No pudimos copiar los datos. Selecciónalos para copiarlos.');
    }
  }

  return (
    <div className="grid gap-5">
      <dl className="grid gap-4">
        <div>
          <dt className="text-apoyo text-tinta-suave">Dirección del panel</dt>
          <dd className="mt-1 break-all">
            <a
              href={url}
              className="font-display text-xl text-marca-texto underline underline-offset-4"
            >
              {url}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-apoyo text-tinta-suave">Administrador</dt>
          <dd className="font-display text-2xl">{alta.administrador.nombre}</dd>
        </div>
        <div>
          <dt className="text-apoyo text-tinta-suave">PIN</dt>
          <dd className="font-display text-3xl tracking-widest">{pin}</dd>
        </div>
      </dl>
      <p className="text-apoyo text-tinta-suave">{nota}</p>
      <button type="button" className={botonMarca} onClick={() => void copiar()}>
        Copiar datos
      </button>
      {mensaje && <p role="status">{mensaje}</p>}
    </div>
  );
}

export function AltaDeNegocio({
  alCrear,
  alCerrar,
}: {
  alCrear: (negocio: NegocioDePlataforma) => void;
  alCerrar: () => void;
}) {
  const { ejecutar } = useSesionDePlataforma();
  const id = useId();
  const [nombre, setNombre] = useState('');
  const [editado, setEditado] = useState<string | null>(null);
  const [tipo, setTipo] = useState<SolicitudDeAlta['tipo']>('cafeteria');
  const [administrador, setAdministrador] = useState('');
  const [pin, setPin] = useState(sugerirPin);
  const [aviso, setAviso] = useState<Aviso>();
  const [pendiente, setPendiente] = useState(false);
  const [creado, setCreado] = useState<NegocioCreado>();
  const [propuesta, setPropuesta] = useState<PropuestaDeNegocio>();
  const subdominio = editado ?? sugerirSubdominio(nombre);

  const atributosDeError = (campo: Campo) => ({
    'aria-labelledby': `${id}-${campo}-etiqueta`,
    'aria-invalid': aviso?.campo === campo || undefined,
    'aria-describedby': aviso?.campo === campo ? `${id}-${campo}` : undefined,
  });

  const errorEn = (campo: Campo) =>
    aviso?.campo === campo && (
      <span className="text-apoyo text-marca-texto" role="alert" id={`${id}-${campo}`}>
        {aviso.mensaje}
      </span>
    );

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (pendiente) return;
    const alta = {
      nombre: nombre.trim(),
      subdominio,
      tipo,
      administrador: { nombre: administrador.trim(), pin },
      ...(propuesta ? { carta: { paleta: propuesta.paleta, secciones: propuesta.secciones } } : {}),
    };
    const problema = revisar(alta);
    setAviso(problema);
    if (problema) return;
    setPendiente(true);
    try {
      const resultado = await ejecutar((token) => crearNegocio(token, alta));
      setCreado(resultado);
      alCrear(resultado.negocio);
    } catch (error) {
      setAviso(avisoDeAlta(error));
    } finally {
      setPendiente(false);
    }
  }

  return (
    <HojaDelPersonal
      titulo={creado ? 'Datos para el dueño' : 'Nuevo negocio'}
      alCerrar={() => {
        if (!pendiente) alCerrar();
      }}
    >
      {creado ? (
        <DatosParaElDueno alta={creado} pin={pin} />
      ) : (
        <form noValidate onSubmit={(evento) => void enviar(evento)}>
          <fieldset disabled={pendiente} className="grid gap-4" aria-busy={pendiente}>
            <AsistenteDelAlta
              propuesta={propuesta}
              alProponer={(sugerida) => {
                setPropuesta(sugerida);
                setNombre(sugerida.nombre);
                setEditado(sugerida.subdominio);
                setTipo(sugerida.tipo);
                setAviso(undefined);
              }}
              alQuitar={() => setPropuesta(undefined)}
            />
            <label className="grid gap-1.5 text-apoyo font-medium">
              <span id={`${id}-nombre-etiqueta`}>Nombre del negocio</span>
              <input
                className={campo}
                value={nombre}
                required
                maxLength={80}
                {...atributosDeError('nombre')}
                onChange={(evento) => {
                  setNombre(evento.target.value);
                  setAviso(undefined);
                }}
              />
              {errorEn('nombre')}
            </label>
            <label className="grid gap-1.5 text-apoyo font-medium">
              <span id={`${id}-subdominio-etiqueta`}>Subdominio</span>
              <input
                className={campo}
                value={subdominio}
                required
                maxLength={63}
                autoCapitalize="none"
                spellCheck={false}
                {...atributosDeError('subdominio')}
                onChange={(evento) => {
                  setEditado(evento.target.value);
                  setAviso(undefined);
                }}
              />
              {errorEn('subdominio')}
            </label>
            <fieldset>
              <legend className="text-apoyo font-medium">Tipo de negocio</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {TIPOS.map(([valor, etiqueta]) => (
                  <label key={valor} className="relative cursor-pointer">
                    <input
                      type="radio"
                      name={`${id}-tipo`}
                      className="peer sr-only"
                      checked={valor === tipo}
                      onChange={() => setTipo(valor)}
                    />
                    <span className="grid min-h-14 place-items-center rounded-2xl border border-linea bg-fondo px-2 font-display text-xl peer-checked:border-marca peer-checked:bg-marca peer-checked:text-sobre-marca peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acento">
                      {etiqueta}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="grid gap-1.5 text-apoyo font-medium">
              <span id={`${id}-administrador-etiqueta`}>Nombre de la persona administradora</span>
              <input
                className={campo}
                value={administrador}
                required
                maxLength={60}
                {...atributosDeError('administrador')}
                onChange={(evento) => {
                  setAdministrador(evento.target.value);
                  setAviso(undefined);
                }}
              />
              {errorEn('administrador')}
            </label>
            <label className="grid gap-1.5 text-apoyo font-medium">
              <span id={`${id}-pin-etiqueta`}>PIN inicial</span>
              <input
                className={campo}
                value={pin}
                inputMode="numeric"
                autoComplete="off"
                required
                maxLength={6}
                {...atributosDeError('pin')}
                onChange={(evento) => {
                  setPin(evento.target.value.replace(/\D/g, ''));
                  setAviso(undefined);
                }}
              />
              {errorEn('pin')}
            </label>
            {errorEn('general')}
            <button type="submit" className={botonMarca}>
              {pendiente ? 'Creando negocio…' : 'Crear negocio'}
            </button>
          </fieldset>
        </form>
      )}
    </HojaDelPersonal>
  );
}
