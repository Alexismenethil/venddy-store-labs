'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { IconoAviso, IconoMesa } from '@/componentes/ui/iconos';
import { ErrorDeLaApi, verificarMesa } from '@/lib/api';
import { guardar, leerGuardado } from './almacenamiento';

export type EstadoDeMesa =
  | { estado: 'sin-mesa' | 'verificando' | 'invalida' | 'sin-conexion' }
  | { estado: 'valida'; token: string; nombre: string };

export function useMesaDelQr(subdominio: string) {
  const clave = `venddy:mesa:${subdominio}`;
  const [mesa, setMesa] = useState<EstadoDeMesa>({ estado: 'sin-mesa' });

  useEffect(() => {
    let secuencia = 0;
    async function verificar() {
      const actual = ++secuencia;
      const url = new URL(window.location.href);
      const qr = new URLSearchParams(url.hash.slice(1)).get('mesa');
      if (qr !== null) {
        url.hash = '';
        window.history.replaceState(null, '', url);
        guardar('sessionStorage', clave, qr);
      }
      const token = qr ?? leerGuardado<string | null>('sessionStorage', clave, null);
      if (token === null) {
        setMesa({ estado: 'sin-mesa' });
        return;
      }

      setMesa({ estado: 'verificando' });
      try {
        const resultado = await verificarMesa(subdominio, token);
        if (actual === secuencia) setMesa({ estado: 'valida', token, nombre: resultado.nombre });
      } catch (error) {
        if (actual !== secuencia) return;
        if (error instanceof ErrorDeLaApi && error.estado === 401) {
          guardar('sessionStorage', clave, null);
          setMesa({ estado: 'invalida' });
        } else {
          setMesa({ estado: 'sin-conexion' });
        }
      }
    }

    const actualizar = () => {
      void verificar();
    };
    actualizar();
    window.addEventListener('hashchange', actualizar);
    return () => {
      secuencia++;
      window.removeEventListener('hashchange', actualizar);
    };
  }, [clave, subdominio]);

  function invalidar() {
    guardar('sessionStorage', clave, null);
    setMesa({ estado: 'invalida' });
  }

  return { mesa, invalidar };
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-start gap-2.5 rounded-[1.1rem] bg-acento/12 px-4 py-3 text-left text-apoyo leading-snug text-tinta"
    >
      <IconoAviso className="mt-px size-4 shrink-0 text-marca-texto" />
      {children}
    </p>
  );
}

export function MesaDelQr({ mesa, enPedido = false }: { mesa: EstadoDeMesa; enPedido?: boolean }) {
  if (mesa.estado === 'valida')
    return (
      <p className="inline-flex items-center gap-2 rounded-full bg-superficie py-1.5 pr-4 pl-1.5 text-apoyo font-semibold text-tinta shadow-suave ring-1 ring-linea">
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-full bg-marca text-sobre-marca"
        >
          <IconoMesa className="size-3.5" />
        </span>
        {mesa.nombre}
      </p>
    );
  if (mesa.estado === 'invalida')
    return <Aviso>El código QR ya no es válido. Pide uno nuevo al personal.</Aviso>;
  if (mesa.estado === 'verificando')
    return (
      <p role="status" className="inline-flex items-center gap-2 text-apoyo text-tinta-suave">
        <span aria-hidden="true" className="latido size-2 rounded-full bg-acento" />
        Verificando la mesa…
      </p>
    );
  if (mesa.estado === 'sin-conexion')
    return (
      <Aviso>No pudimos verificar la mesa. Revisa la conexión y vuelve a escanear el código.</Aviso>
    );
  return enPedido ? <Aviso>Escanea el código QR de tu mesa para enviar el pedido.</Aviso> : null;
}
