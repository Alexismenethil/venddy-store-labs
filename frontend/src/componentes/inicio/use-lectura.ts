'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';

export interface Lectura<T> {
  datos: T | undefined;
  error: string;
  reintentar: () => void;
}

export function useLectura<T>(leer: (subdominio: string, token: string) => Promise<T>): Lectura<T> {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [datos, setDatos] = useState<T>();
  const [error, setError] = useState('');
  const [vuelta, setVuelta] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: la vuelta fuerza una nueva lectura.
  useEffect(() => {
    let vivo = true;
    ejecutar((token) => leer(subdominio, token))
      .then((resultado) => {
        if (!vivo) return;
        setDatos(resultado);
        setError('');
      })
      .catch((e) => vivo && setError(mensajeDelPersonal(e)));
    return () => {
      vivo = false;
    };
  }, [ejecutar, leer, subdominio, vuelta]);

  return { datos, error, reintentar: useCallback(() => setVuelta((v) => v + 1), []) };
}
