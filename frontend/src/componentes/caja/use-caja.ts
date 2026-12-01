'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  type CuentaPorCobrar,
  consultarCuentas,
  consultarTurno,
  type TurnoDeCaja,
} from '@/lib/api-de-caja';

interface VistaDeCaja {
  turno: TurnoDeCaja | null;
  cuentas: CuentaPorCobrar[];
}
const INTERVALO_MS = 25_000;

export function useCaja() {
  const { estado, ejecutar, subdominio } = useSesionDelPersonal();
  const activa = estado.fase === 'panel';
  const [datos, setDatos] = useState<VistaDeCaja | null>(null);
  const [aviso, setAviso] = useState('');
  const secuencia = useRef(0);

  const leer = useCallback(async () => {
    if (!activa) return;
    const generacion = ++secuencia.current;
    try {
      const [turno, { cuentas }] = await ejecutar((token) =>
        Promise.all([consultarTurno(subdominio, token), consultarCuentas(subdominio, token)]),
      );
      if (generacion === secuencia.current) {
        setDatos({ turno, cuentas });
        setAviso('');
      }
    } catch (error) {
      if (generacion === secuencia.current) setAviso(mensajeDelPersonal(error));
    }
  }, [activa, ejecutar, subdominio]);

  useEffect(() => {
    void leer();
    const alVolver = () => {
      if (document.visibilityState === 'visible') void leer();
    };
    const reloj = window.setInterval(alVolver, INTERVALO_MS);
    window.addEventListener('online', alVolver);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      secuencia.current++;
      window.clearInterval(reloj);
      window.removeEventListener('online', alVolver);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [leer]);

  function reflejarTurno(turno: TurnoDeCaja | null) {
    secuencia.current++;
    setDatos((actual) => ({ turno, cuentas: actual?.cuentas ?? [] }));
  }

  return { datos, aviso, leer, reflejarTurno };
}

function consultarPantalla() {
  return window.matchMedia?.('(min-width: 64rem)');
}
function escucharPantalla(actualizar: () => void) {
  const pantalla = consultarPantalla();
  pantalla?.addEventListener('change', actualizar);
  return () => pantalla?.removeEventListener('change', actualizar);
}
function esPantallaAncha() {
  return consultarPantalla()?.matches ?? false;
}

export function usePantallaAncha() {
  return useSyncExternalStore(escucharPantalla, esPantallaAncha, () => false);
}
