'use client';

import { useEffect, useState } from 'react';
import { guardar, leerGuardado } from '@/componentes/pedido/almacenamiento';
import { armarSonido } from './sonido';

export function useSonidoDeCocina(clave: string) {
  const [preferenciaSonido, setPreferenciaSonido] = useState(false);
  const [sonido, setSonido] = useState(false);

  useEffect(() => {
    setPreferenciaSonido(leerGuardado('localStorage', `${clave}:sonido`, false));
  }, [clave]);

  useEffect(() => {
    if (!preferenciaSonido || sonido) return;
    const armar = async () => {
      if (await armarSonido()) setSonido(true);
    };
    window.addEventListener('pointerup', armar, { once: true });
    window.addEventListener('keydown', armar, { once: true });
    return () => {
      window.removeEventListener('pointerup', armar);
      window.removeEventListener('keydown', armar);
    };
  }, [preferenciaSonido, sonido]);

  async function alternarSonido() {
    if (sonido) {
      setSonido(false);
      setPreferenciaSonido(false);
      guardar('localStorage', `${clave}:sonido`, false);
    } else if (await armarSonido()) {
      setSonido(true);
      setPreferenciaSonido(true);
      guardar('localStorage', `${clave}:sonido`, true);
    }
  }

  return { sonido, alternarSonido };
}
