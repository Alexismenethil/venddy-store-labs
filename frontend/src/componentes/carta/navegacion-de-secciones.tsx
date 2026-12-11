'use client';

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { SeccionDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { clasesDePestana, PestanaDeSeccion } from './pestana-de-seccion';

const BASE = 100;
const PIEZA =
  'absolute top-0 left-0 h-full origin-left bg-marca transition-transform duration-[560ms] ease-liquido';

type Geometria = { x: number; ancho: number };

export function NavegacionDeSecciones({
  secciones,
  accion,
}: {
  secciones: SeccionDeCarta[];
  accion?: ReactNode;
}) {
  const [activa, setActiva] = useState(secciones[0]?.id);
  const [desplazada, setDesplazada] = useState(false);
  const barra = useRef<HTMLDivElement>(null);
  const enlaces = useRef<(HTMLElement | null)[]>([]);
  const [medidas, setMedidas] = useState<{ pista: number; alto: number; pestanas: Geometria[] }>();
  const indice = Math.max(
    0,
    secciones.findIndex(({ id }) => id === activa),
  );
  const pestana = medidas?.pestanas[indice];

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

  const medir = useCallback(() => {
    const pista = barra.current;
    if (!pista) return;
    setMedidas({
      pista: pista.scrollWidth,
      alto: enlaces.current[0]?.offsetHeight ?? 0,
      pestanas: enlaces.current
        .slice(0, secciones.length)
        .map((enlace) => ({ x: enlace?.offsetLeft ?? 0, ancho: enlace?.offsetWidth ?? 0 })),
    });
  }, [secciones.length]);

  useEffect(() => {
    medir();
    document.fonts?.ready.then(medir).catch(() => undefined);
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    for (const enlace of enlaces.current) if (enlace) observador.observe(enlace);
    if (barra.current) observador.observe(barra.current);
    return () => observador.disconnect();
  }, [medir]);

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

  const alto = medidas?.alto ?? 0;
  const recorte = pestana
    ? `inset(0px ${Math.max(0, (medidas?.pista ?? 0) - pestana.x - pestana.ancho)}px 0px ${pestana.x}px round 9999px)`
    : 'inset(0px 100% 0px 0px)';

  return (
    <div className="pointer-events-none sticky top-0 z-20 px-2.5 pt-2 pb-1 sm:px-margen sm:pt-3 md:top-16 md:pt-1.5">
      <nav
        aria-label="Secciones de la carta"
        className="cristal pointer-events-auto mx-auto flex max-w-6xl items-center overflow-hidden rounded-full border border-linea/70 shadow-flotante"
      >
        {accion && <div className="entra shrink-0 py-1 pl-1.5">{accion}</div>}
        <div
          className={unirClases(
            'min-w-0 flex-1',
            desplazada ? 'difumina-lados' : 'difumina-derecha',
          )}
        >
          <div
            ref={barra}
            onScroll={(evento) => setDesplazada(evento.currentTarget.scrollLeft > 4)}
            className="sin-barra relative flex gap-1 overflow-x-auto p-1"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-1 left-0">
              {pestana && alto > 0 && (
                <>
                  <span
                    className={unirClases(PIEZA, 'rounded-full bg-transparent shadow-suave')}
                    style={{
                      width: BASE,
                      transform: `translateX(${pestana.x}px) scaleX(${pestana.ancho / BASE})`,
                    }}
                  />
                  <span
                    className={PIEZA}
                    style={{
                      width: BASE,
                      transform: `translateX(${pestana.x + alto / 2}px) scaleX(${Math.max(0, pestana.ancho - alto) / BASE})`,
                    }}
                  />
                  <span
                    className={unirClases(PIEZA, 'rounded-full')}
                    style={{ width: alto, transform: `translateX(${pestana.x}px)` }}
                  />
                  <span
                    className={unirClases(PIEZA, 'rounded-full')}
                    style={{
                      width: alto,
                      transform: `translateX(${pestana.x + pestana.ancho - alto}px)`,
                    }}
                  />
                </>
              )}
            </div>

            {secciones.map((seccion, posicion) => (
              <span
                key={seccion.id}
                ref={(elemento) => {
                  enlaces.current[posicion] = elemento;
                }}
                className="flex shrink-0"
              >
                <PestanaDeSeccion
                  href={`#seccion-${seccion.id}`}
                  activa={activa === seccion.id}
                  foto={seccion.productos.find(({ foto }) => foto)?.foto}
                >
                  {seccion.nombre}
                </PestanaDeSeccion>
              </span>
            ))}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-0 transition-[clip-path] duration-[560ms] ease-liquido"
              style={{ width: medidas?.pista || '100%', clipPath: recorte }}
            >
              {secciones.map((seccion, posicion) => {
                const geometria = medidas?.pestanas[posicion];
                const conFoto = seccion.productos.some(({ foto }) => foto);
                return (
                  geometria && (
                    <span
                      key={seccion.id}
                      className={unirClases(
                        clasesDePestana(conFoto),
                        'absolute top-0 text-sobre-marca',
                      )}
                      style={{ left: geometria.x, width: geometria.ancho }}
                    >
                      {conFoto && (
                        <span className="size-9 shrink-0 rounded-full ring-2 ring-sobre-marca/45" />
                      )}
                      {seccion.nombre}
                    </span>
                  )
                );
              })}
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}
