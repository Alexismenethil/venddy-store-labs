'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

interface IdentidadDeGoogle {
  initialize(opciones: {
    client_id: string;
    callback: (respuesta: { credential: string }) => void;
    ux_mode: 'popup';
    context: 'signin';
    itp_support: boolean;
  }): void;
  renderButton(contenedor: HTMLElement, opciones: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: IdentidadDeGoogle } };
  }
}

const SCRIPT_DE_GOOGLE = 'https://accounts.google.com/gsi/client';
let carga: Promise<IdentidadDeGoogle> | null = null;

export function cargarGoogle(): Promise<IdentidadDeGoogle> {
  const lista = window.google?.accounts?.id;
  if (lista) return Promise.resolve(lista);
  carga ??= new Promise((resolver, rechazar) => {
    const script = document.createElement('script');
    script.src = SCRIPT_DE_GOOGLE;
    script.async = true;
    script.onload = () => {
      const identidad = window.google?.accounts?.id;
      if (identidad) resolver(identidad);
      else rechazar(new Error('Google Identity no está disponible.'));
    };
    script.onerror = () => {
      carga = null;
      rechazar(new Error('Google Identity no cargó.'));
    };
    document.head.append(script);
  });
  return carga;
}

export function BotonDeGoogle({
  clienteId,
  alRecibir,
  mientrasCarga,
}: {
  clienteId: string;
  alRecibir: (credencial: string) => void;
  mientrasCarga?: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const receptor = useRef(alRecibir);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');

  useEffect(() => {
    receptor.current = alRecibir;
  }, [alRecibir]);

  useEffect(() => {
    let vivo = true;
    cargarGoogle()
      .then((identidad) => {
        const contenedor = caja.current;
        if (!vivo || !contenedor) return;
        identidad.initialize({
          client_id: clienteId,
          callback: ({ credential }) => receptor.current(credential),
          ux_mode: 'popup',
          context: 'signin',
          itp_support: true,
        });
        identidad.renderButton(contenedor, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          locale: 'es',
          width: Math.min(contenedor.clientWidth || 320, 400),
        });
        setEstado('listo');
      })
      .catch(() => vivo && setEstado('error'));
    return () => {
      vivo = false;
    };
  }, [clienteId]);

  return (
    <div className="space-y-2">
      <div
        ref={caja}
        data-boton-de-google
        className="flex min-h-11 w-full justify-center overflow-hidden rounded-full"
      />
      {estado === 'cargando' &&
        (mientrasCarga ?? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 text-nota text-tinta-suave"
          >
            <span aria-hidden="true" className="latido size-1.5 rounded-full bg-acento" />
            Preparando el acceso con Google…
          </p>
        ))}
      {estado === 'error' && (
        <p role="alert" className="text-center text-apoyo text-tinta-suave">
          No pudimos cargar Google. Revisa la conexión y vuelve a abrir tu cuenta.
        </p>
      )}
    </div>
  );
}
