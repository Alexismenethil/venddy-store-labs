'use client';

import { useEffect, useRef, useState } from 'react';

export const MENSAJE_DE_GOOGLE = 'venddy-google';

export function urlDeLaVentanaDeGoogle(
  subdominio: string,
  { protocol, host }: { protocol: string; host: string },
  estado: string,
): URL {
  const raiz = host.startsWith(`${subdominio}.`) ? host.slice(subdominio.length + 1) : host;
  const url = new URL('/cuenta/google', `${protocol}//${raiz}`);
  url.searchParams.set('negocio', subdominio);
  url.searchParams.set('origen', `${protocol}//${host}`);
  url.searchParams.set('estado', estado);
  return url;
}

function LogoDeGoogle() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.45.34-2.11V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

export function AccesoConGoogle({
  subdominio,
  deshabilitado,
  alRecibir,
}: {
  subdominio: string;
  deshabilitado: boolean;
  alRecibir: (credencial: string) => void;
}) {
  const intento = useRef<{ ventana: Window; origen: string; estado: string } | null>(null);
  const receptor = useRef(alRecibir);
  const [bloqueada, setBloqueada] = useState(false);

  useEffect(() => {
    receptor.current = alRecibir;
  }, [alRecibir]);

  useEffect(() => {
    const recibir = ({ origin, source, data }: MessageEvent) => {
      const actual = intento.current;
      if (
        !actual ||
        origin !== actual.origen ||
        source !== actual.ventana ||
        data?.tipo !== MENSAJE_DE_GOOGLE ||
        data.estado !== actual.estado ||
        typeof data.credencial !== 'string'
      )
        return;
      intento.current = null;
      receptor.current(data.credencial);
    };
    window.addEventListener('message', recibir);
    return () => {
      window.removeEventListener('message', recibir);
      intento.current?.ventana.close();
    };
  }, []);

  function abrir() {
    const estado = crypto.randomUUID();
    const url = urlDeLaVentanaDeGoogle(subdominio, window.location, estado);
    intento.current?.ventana.close();
    const ventana = window.open(url, MENSAJE_DE_GOOGLE, 'popup,width=440,height=640');
    intento.current = ventana ? { ventana, origen: url.origin, estado } : null;
    setBloqueada(!ventana);
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={deshabilitado}
        onClick={abrir}
        className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-white px-5 text-apoyo font-semibold text-[#1f1f1f] ring-1 ring-linea transition-[box-shadow,scale] duration-300 ease-suave hover:shadow-suave active:scale-[0.99] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-acento"
      >
        <LogoDeGoogle />
        Continuar con Google
      </button>
      {bloqueada && (
        <p role="alert" className="text-center text-apoyo text-tinta-suave">
          Permite las ventanas emergentes para continuar con Google.
        </p>
      )}
    </div>
  );
}
