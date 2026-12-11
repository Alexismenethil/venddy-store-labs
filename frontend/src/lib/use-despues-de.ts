'use client';

import { useEffect, useState } from 'react';

type Umbral = (y: number) => void;
const umbrales = new Set<Umbral>();
let cuadro = 0;

function revisarTodos() {
  cuadro = 0;
  for (const revisar of umbrales) revisar(window.scrollY);
}

function alDesplazar() {
  if (!cuadro) cuadro = requestAnimationFrame(revisarTodos);
}

export function useDespuesDe(umbral: number): boolean {
  const [pasado, setPasado] = useState(false);

  useEffect(() => {
    const revisar: Umbral = (y) => setPasado(y > umbral);
    revisar(window.scrollY);
    if (umbrales.size === 0) window.addEventListener('scroll', alDesplazar, { passive: true });
    umbrales.add(revisar);
    return () => {
      umbrales.delete(revisar);
      if (umbrales.size > 0) return;
      window.removeEventListener('scroll', alDesplazar);
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    };
  }, [umbral]);

  return pasado;
}

export function useEsEscritorio(): boolean {
  const [escritorio, setEscritorio] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia?.('(min-width: 48rem)');
    if (!consulta) return;
    const actualizar = () => setEscritorio(consulta.matches);
    actualizar();
    consulta.addEventListener('change', actualizar);
    return () => consulta.removeEventListener('change', actualizar);
  }, []);

  return escritorio;
}
