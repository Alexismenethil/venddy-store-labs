'use client';

import { useRef, useState } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';

export function useOperacionDeCaja(leer: () => Promise<void>) {
  const { ejecutar } = useSesionDelPersonal();
  const [problema, setProblema] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const trabajando = useRef(false);

  async function operar<T>(
    peticion: (token: string) => Promise<T>,
    terminado: (respuesta: T) => void,
    releer = true,
  ) {
    if (trabajando.current) return;
    trabajando.current = true;
    setOcupado(true);
    setProblema('');
    try {
      terminado(await ejecutar(peticion));
      if (releer) void leer();
    } catch (error) {
      setProblema(mensajeDelPersonal(error));
      if (releer) void leer();
    } finally {
      trabajando.current = false;
      setOcupado(false);
    }
  }

  return { problema, setProblema, ocupado, operar };
}
