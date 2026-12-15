'use client';

import { type FormEvent, useId, useState } from 'react';
import {
  type Aviso,
  avisoDeAlta,
  revisar,
  sugerirPin,
} from '@/componentes/plataforma/alta-de-negocio';
import { IconoIrA } from '@/componentes/ui/iconos';
import { ErrorDeLaApi } from '@/lib/api';
import { crearNegocioPropio } from '@/lib/api-de-altas';
import type { NegocioCreado, PropuestaDeNegocio } from '@/lib/api-de-plataforma';
import { sugerirSubdominio } from '@/lib/subdominio';
import { CartaPropuesta } from './carta-propuesta';
import { EsperaDelAlta } from './espera-del-alta';

const TIPOS = [
  ['cafeteria', 'Cafetería'],
  ['restaurante', 'Restaurante'],
] as const;

export function RevisionDelAlta({
  credencial,
  propuesta,
  dueno,
  alCrear,
  alVolver,
}: {
  credencial: string;
  propuesta?: PropuestaDeNegocio;
  dueno: string;
  alCrear: (alta: NegocioCreado, pin: string) => void;
  alVolver: () => void;
}) {
  const id = useId();
  const [nombre, setNombre] = useState(propuesta?.nombre ?? '');
  const [subdominio, setSubdominio] = useState(propuesta?.subdominio ?? '');
  const [tipo, setTipo] = useState<PropuestaDeNegocio['tipo']>(propuesta?.tipo ?? 'cafeteria');
  const [administrador, setAdministrador] = useState(dueno);
  const [pin, setPin] = useState(sugerirPin);
  const [aviso, setAviso] = useState<Aviso>();
  const [pendiente, setPendiente] = useState(false);
  const dominio = typeof window === 'undefined' ? 'venddy.store' : window.location.host;

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (pendiente) return;
    const alta = {
      nombre: nombre.trim(),
      subdominio: subdominio || sugerirSubdominio(nombre),
      tipo,
      administrador: { nombre: administrador.trim(), pin },
      ...(propuesta ? { carta: { paleta: propuesta.paleta, secciones: propuesta.secciones } } : {}),
    };
    const problema = revisar(alta);
    setAviso(problema);
    if (problema) return;
    setPendiente(true);
    try {
      alCrear(await crearNegocioPropio(credencial, alta), pin);
    } catch (error) {
      setAviso(
        error instanceof ErrorDeLaApi && error.problema?.codigo === 'alta-ya-registrada'
          ? { campo: 'general', mensaje: 'Tu cuenta ya tiene un negocio en Venddy.' }
          : avisoDeAlta(error),
      );
    } finally {
      setPendiente(false);
    }
  }

  const campoCon = (campo: Aviso['campo']) => ({
    'aria-invalid': aviso?.campo === campo || undefined,
    'aria-describedby': aviso?.campo === campo ? `${id}-aviso` : undefined,
  });
  const avisoEn = (campo: Aviso['campo']) =>
    aviso?.campo === campo && (
      <span id={`${id}-aviso`} role="alert" className="alta-aviso">
        {aviso.mensaje}
      </span>
    );

  return (
    <div
      className={
        propuesta
          ? 'alta-entrada mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2 lg:gap-14'
          : 'alta-entrada mx-auto max-w-xl'
      }
    >
      <form noValidate onSubmit={(evento) => void crear(evento)} className="grid gap-7">
        <div>
          <h1 className="alta-titulo">
            {propuesta ? (
              <>
                Así nace <em>{propuesta.nombre}</em>
              </>
            ) : (
              'Los datos de tu negocio'
            )}
          </h1>
          <p className="alta-texto mt-4">
            Revisa el nombre y la dirección. Con el PIN entras a tu panel.
          </p>
        </div>
        <fieldset disabled={pendiente} aria-busy={pendiente} className="grid gap-5">
          <label className="grid gap-2">
            <span className="alta-etiqueta">Nombre del negocio</span>
            <input
              className="alta-campo"
              value={nombre}
              maxLength={80}
              {...campoCon('nombre')}
              onChange={(evento) => {
                setNombre(evento.target.value);
                setAviso(undefined);
              }}
            />
            {avisoEn('nombre')}
          </label>
          <label className="grid gap-2">
            <span className="alta-etiqueta">Dirección de tu carta</span>
            <span className="alta-campo flex items-center gap-1 focus-within:shadow-[inset_0_0_0_2px_var(--miel)]">
              <input
                className="w-full min-w-0 bg-transparent outline-none"
                value={subdominio}
                maxLength={63}
                autoCapitalize="none"
                spellCheck={false}
                placeholder={sugerirSubdominio(nombre) || 'tu-negocio'}
                {...campoCon('subdominio')}
                onChange={(evento) => {
                  setSubdominio(evento.target.value.toLowerCase());
                  setAviso(undefined);
                }}
              />
              <span className="alta-nota shrink-0">.{dominio.replace(/^www\./, '')}</span>
            </span>
            {avisoEn('subdominio')}
          </label>
          <fieldset className="grid gap-2">
            <legend className="alta-etiqueta mb-2">Tipo de negocio</legend>
            <div className="grid grid-cols-2 gap-2">
              {TIPOS.map(([valor, etiqueta]) => (
                <label key={valor} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name={`${id}-tipo`}
                    className="peer sr-only"
                    checked={valor === tipo}
                    onChange={() => setTipo(valor)}
                  />
                  <span className="alta-opcion">{etiqueta}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <label className="grid gap-2">
              <span className="alta-etiqueta">Tu nombre</span>
              <input
                className="alta-campo"
                value={administrador}
                maxLength={60}
                {...campoCon('administrador')}
                onChange={(evento) => {
                  setAdministrador(evento.target.value);
                  setAviso(undefined);
                }}
              />
              {avisoEn('administrador')}
            </label>
            <label className="grid gap-2">
              <span className="alta-etiqueta">Tu PIN</span>
              <input
                className="alta-campo tracking-[0.3em]"
                value={pin}
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                {...campoCon('pin')}
                onChange={(evento) => {
                  setPin(evento.target.value.replace(/\D/g, ''));
                  setAviso(undefined);
                }}
              />
            </label>
          </div>
          {avisoEn('pin')}
          {avisoEn('general')}
        </fieldset>
        {pendiente ? (
          <div className="alta-panel">
            <EsperaDelAlta
              titulo="Creando tu negocio…"
              detalle="En cuanto esté listo, verás los datos para abrir tu panel."
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="submit" className="portada-boton">
              Crear mi negocio
              <span className="portada-boton-flecha">
                <IconoIrA className="size-4" />
              </span>
            </button>
            <button type="button" className="portada-enlace" onClick={alVolver}>
              Volver a describir
            </button>
          </div>
        )}
      </form>
      {propuesta && <CartaPropuesta propuesta={propuesta} />}
    </div>
  );
}
