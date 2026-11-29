'use client';

import { useEffect, useRef, useState } from 'react';
import type { SeccionDeCarta } from '@/lib/api';
import { PestanaDeSeccion } from './pestana-de-seccion';

export function NavegacionDeSecciones({ secciones }: { secciones: SeccionDeCarta[] }) {
  const [activa, setActiva] = useState(secciones[0]?.id);
  const barra = useRef<HTMLElement>(null);

  useEffect(() => {
    const elementos = Array.from(document.querySelectorAll<HTMLElement>('[data-seccion-de-carta]'));
    if (elementos.length === 0 || typeof IntersectionObserver === 'undefined') return;

    function seleccionarVisible() {
      const limite = (barra.current?.getBoundingClientRect().height ?? 0) + 30;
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
    <nav
      aria-label="Secciones de la carta"
      ref={barra}
      className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-b border-linea bg-fondo px-5 py-3 sm:px-8"
    >
      {secciones.map((seccion) => (
        <PestanaDeSeccion
          key={seccion.id}
          href={`#seccion-${seccion.id}`}
          activa={activa === seccion.id}
          foto={seccion.productos[0]?.foto}
        >
          {seccion.nombre}
        </PestanaDeSeccion>
      ))}
    </nav>
  );
}
