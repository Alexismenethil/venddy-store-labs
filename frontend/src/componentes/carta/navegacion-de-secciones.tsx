'use client';

import { useEffect, useRef, useState } from 'react';
import type { SeccionDeCarta } from '@/lib/api';
import { PestanaDeSeccion } from './pestana-de-seccion';

export function NavegacionDeSecciones({ secciones }: { secciones: SeccionDeCarta[] }) {
  const [activa, setActiva] = useState(secciones[0]?.id);
  const barra = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elementos = Array.from(document.querySelectorAll<HTMLElement>('[data-seccion-de-carta]'));
    if (elementos.length === 0 || typeof IntersectionObserver === 'undefined') return;

    function seleccionarVisible() {
      const limite = (barra.current?.getBoundingClientRect().bottom ?? 0) + 30;
      const inferior =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const visible = inferior
        ? elementos.at(-1)
        : (elementos.findLast((elemento) => elemento.getBoundingClientRect().top <= limite) ??
          elementos[0]);
      setActiva(visible?.dataset.seccionDeCarta);
    }

    const observador = new IntersectionObserver(seleccionarVisible, {
      rootMargin: '-86px 0px -55% 0px',
    });
    for (const elemento of elementos) observador.observe(elemento);
    // Una sección corta puede quedar visible al llegar al final sin alcanzar la barra.
    window.addEventListener('scroll', seleccionarVisible, { passive: true });
    return () => {
      observador.disconnect();
      window.removeEventListener('scroll', seleccionarVisible);
    };
  }, []);

  useEffect(() => {
    const nav = barra.current;
    if (!nav || typeof nav.scrollTo !== 'function' || !activa) return;
    const enlace = nav.querySelector<HTMLElement>(`[href="#seccion-${CSS.escape(activa)}"]`);
    if (!enlace) return;
    const ancho = nav.getBoundingClientRect();
    const posicion = enlace.getBoundingClientRect();
    if (posicion.left >= ancho.left && posicion.right <= ancho.right) return;
    nav.scrollTo({
      left: nav.scrollLeft + posicion.left - ancho.left - (ancho.width - posicion.width) / 2,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }, [activa]);

  if (secciones.length === 0) return null;

  return (
    <div className="pointer-events-none sticky top-0 z-20 px-2.5 pt-2 pb-1 sm:px-margen sm:pt-3">
      <nav
        aria-label="Secciones de la carta"
        className="cristal pointer-events-auto mx-auto max-w-6xl overflow-hidden rounded-full border border-linea/70 shadow-flotante"
      >
        <div ref={barra} className="sin-barra difumina-derecha flex gap-1 overflow-x-auto p-1">
          {secciones.map((seccion) => (
            <PestanaDeSeccion
              key={seccion.id}
              href={`#seccion-${seccion.id}`}
              activa={activa === seccion.id}
              foto={seccion.productos.find(({ foto }) => foto)?.foto}
            >
              {seccion.nombre}
            </PestanaDeSeccion>
          ))}
        </div>
      </nav>
    </div>
  );
}
