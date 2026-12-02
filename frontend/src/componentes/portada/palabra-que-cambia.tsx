'use client';

import { useEffect, useState } from 'react';

export function PalabraQueCambia({
  palabras,
  intervalo = 2400,
}: {
  palabras: readonly string[];
  intervalo?: number;
}) {
  const [actual, setActual] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const reloj = window.setInterval(
      () => setActual((indice) => (indice + 1) % palabras.length),
      intervalo,
    );
    return () => window.clearInterval(reloj);
  }, [palabras.length, intervalo]);

  return (
    <span aria-hidden="true" className="portada-palabra">
      {palabras.map((palabra, indice) => (
        <span key={palabra} data-visible={indice === actual ? '' : undefined}>
          {palabra}.
        </span>
      ))}
    </span>
  );
}
