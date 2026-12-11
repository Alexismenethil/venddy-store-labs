'use client';

import { useEffect, useRef, useState } from 'react';

export function PalabraQueCambia({
  palabras,
  intervalo = 2600,
}: {
  palabras: readonly string[];
  intervalo?: number;
}) {
  const [actual, setActual] = useState(0);
  const caja = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const reloj = window.setInterval(
      () => setActual((indice) => (indice + 1) % palabras.length),
      intervalo,
    );
    return () => window.clearInterval(reloj);
  }, [palabras.length, intervalo]);

  useEffect(() => {
    const nodo = caja.current;
    const visible = nodo?.children[actual];
    if (!nodo || !visible || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(([medida]) => {
      const ancho = medida?.borderBoxSize[0]?.inlineSize;
      if (ancho) nodo.style.width = `${ancho}px`;
    });
    observador.observe(visible);
    return () => observador.disconnect();
  }, [actual]);

  return (
    <span ref={caja} aria-hidden="true" className="portada-palabra">
      {palabras.map((palabra, indice) => (
        <span key={palabra} data-visible={indice === actual ? '' : undefined}>
          {palabra}.
        </span>
      ))}
    </span>
  );
}
