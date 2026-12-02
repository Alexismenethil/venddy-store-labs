'use client';

import { type FormEvent, useEffect, useId, useState } from 'react';
import { IconoSiguiente } from '@/componentes/ui/iconos';
import { negociosPorRuta } from '@/lib/subdominio';

const SUBDOMINIO = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function urlDelPanel(
  subdominio: string,
  { protocol, host }: { protocol: string; host: string },
) {
  if (negociosPorRuta()) return `${protocol}//${host}/personal/${encodeURIComponent(subdominio)}`;
  return `${protocol}//${subdominio}.${host.replace(/^www\./, '')}/personal`;
}

export function IngresoAlNegocio({
  alIr = (url: string) => window.location.assign(url),
}: {
  alIr?: (url: string) => void;
}) {
  const id = useId();
  const [subdominio, setSubdominio] = useState('');
  const [dominio, setDominio] = useState('venddy.store');
  const [error, setError] = useState('');

  useEffect(() => setDominio(window.location.host.replace(/^www\./, '')), []);

  function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpio = subdominio.trim().toLowerCase();
    if (!SUBDOMINIO.test(limpio)) {
      setError('Usa solo letras minúsculas, números y guiones, como «mi-cafe».');
      return;
    }
    setError('');
    alIr(urlDelPanel(limpio, window.location));
  }

  return (
    <form onSubmit={entrar} noValidate aria-label="Ingreso al negocio" className="w-full max-w-md">
      <label htmlFor={`${id}-subdominio`} className="text-[0.82rem] font-medium text-tinta-suave">
        Ingresa a tu negocio
      </label>
      <div className="mt-2 flex h-14 items-center rounded-full bg-superficie pl-5 shadow-[0_1px_0_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(15_23_42/0.25)] ring-1 ring-tinta/12 transition-shadow focus-within:ring-2 focus-within:ring-marca">
        <input
          id={`${id}-subdominio`}
          value={subdominio}
          onChange={(evento) => setSubdominio(evento.target.value)}
          aria-describedby={error ? `${id}-error` : `${id}-dominio`}
          aria-invalid={Boolean(error)}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="tu-negocio"
          className="w-full min-w-0 flex-1 bg-transparent text-[1rem] text-tinta outline-none placeholder:text-tinta-suave/60"
        />
        <span
          id={`${id}-dominio`}
          className="hidden shrink-0 pr-3 text-[0.95rem] text-tinta-suave sm:inline"
        >
          {negociosPorRuta() ? ` en ${dominio}` : `.${dominio}`}
        </span>
        <button
          type="submit"
          className="group mr-1.5 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-marca px-5 text-[0.95rem] font-semibold text-sobre-marca transition-colors hover:bg-marca/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
        >
          Entrar
          <IconoSiguiente className="size-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-[0.85rem] text-marca-texto">
          {error}
        </p>
      )}
    </form>
  );
}
