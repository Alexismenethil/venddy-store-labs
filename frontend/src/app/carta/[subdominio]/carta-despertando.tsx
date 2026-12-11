'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { API_PUBLICA } from '@/lib/cliente-http';
import { CartaNoDisponible } from './carta-no-disponible';

const ESPERA_MAXIMA_MS = 90_000;
const PAUSA_MS = 3_000;

async function apiEnVivo(senal: AbortSignal): Promise<boolean> {
  const respuesta = await fetch(new URL('/salud/en-vivo', API_PUBLICA), {
    cache: 'no-store',
    signal: senal,
  }).catch(() => undefined);
  return respuesta?.ok === true;
}

function pausa(senal: AbortSignal): Promise<void> {
  return new Promise((continuar) => {
    const terminar = () => {
      clearTimeout(temporizador);
      senal.removeEventListener('abort', terminar);
      continuar();
    };
    const temporizador = setTimeout(terminar, PAUSA_MS);
    senal.addEventListener('abort', terminar, { once: true });
  });
}

export function CartaDespertando() {
  const router = useRouter();
  const [agotada, setAgotada] = useState(false);
  const [recargando, recargar] = useTransition();
  const recargo = useRef(false);

  useEffect(() => {
    if (recargo.current && !recargando) setAgotada(true);
  }, [recargando]);

  useEffect(() => {
    if (agotada) return;
    const control = new AbortController();
    const plazo = setTimeout(() => {
      control.abort();
      setAgotada(true);
    }, ESPERA_MAXIMA_MS);

    async function esperarLaApi() {
      while (!control.signal.aborted) {
        const enVivo = await apiEnVivo(control.signal);
        if (control.signal.aborted) return;
        if (enVivo) {
          clearTimeout(plazo);
          recargo.current = true;
          recargar(() => router.refresh());
          return;
        }
        await pausa(control.signal);
      }
    }

    void esperarLaApi();
    return () => {
      clearTimeout(plazo);
      control.abort();
    };
  }, [agotada, router]);

  if (agotada) {
    return (
      <CartaNoDisponible
        alReintentar={() => {
          recargo.current = false;
          setAgotada(false);
        }}
      />
    );
  }

  return (
    <main
      aria-busy="true"
      className="resplandor mx-auto grid min-h-dvh max-w-lg content-center justify-items-center px-6 py-12 text-center"
    >
      <p className="rotulo text-marca-texto">Un momento</p>
      <h1 className="mt-3 font-display text-4xl leading-tight">Despertando la carta…</h1>
      <span aria-hidden="true" className="filete latido mt-6 w-40" />
      <p role="status" className="mt-6 text-tinta-suave">
        Se abrirá sola; puede tardar hasta un minuto.
      </p>
    </main>
  );
}
