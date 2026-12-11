'use client';

import Image from 'next/image';
import { type CSSProperties, useEffect, useRef } from 'react';

type Lugar = { x: string; y: string; ancho: string };

interface Plato {
  nombre: string;
  ancho: number;
  alto: number;
  profundidad: number;
  giro: number;
  escritorio: Lugar;
  telefono?: Lugar;
}

const PLATOS: Plato[] = [
  {
    nombre: 'copa-oreo',
    ancho: 465,
    alto: 686,
    profundidad: 0.92,
    giro: -7,
    escritorio: { x: '4%', y: '12%', ancho: 'clamp(9rem, 14vw, 15rem)' },
    telefono: { x: '-6%', y: '10%', ancho: '28vw' },
  },
  {
    nombre: 'capuchino',
    ancho: 516,
    alto: 500,
    profundidad: 0.3,
    giro: 6,
    escritorio: { x: '31%', y: '5%', ancho: 'clamp(5rem, 8vw, 8.5rem)' },
    telefono: { x: '40%', y: '3%', ancho: '22vw' },
  },
  {
    nombre: 'banana-split',
    ancho: 630,
    alto: 507,
    profundidad: 0.62,
    giro: 9,
    escritorio: { x: '63%', y: '5%', ancho: 'clamp(9rem, 15vw, 16rem)' },
    telefono: { x: '66%', y: '9%', ancho: '40vw' },
  },
  {
    nombre: 'jugo-de-pina',
    ancho: 446,
    alto: 720,
    profundidad: 0.28,
    giro: -11,
    escritorio: { x: '92%', y: '18%', ancho: 'clamp(5rem, 7vw, 7.5rem)' },
  },
  {
    nombre: 'milkshake-de-oreo',
    ancho: 270,
    alto: 720,
    profundidad: 1,
    giro: 8,
    escritorio: { x: '86%', y: '36%', ancho: 'clamp(5.5rem, 8.5vw, 9rem)' },
    telefono: { x: '4%', y: '73%', ancho: '17vw' },
  },
  {
    nombre: 'crepe-tropical',
    ancho: 720,
    alto: 711,
    profundidad: 0.86,
    giro: -16,
    escritorio: { x: '71%', y: '64%', ancho: 'clamp(12rem, 22vw, 23rem)' },
    telefono: { x: '52%', y: '73%', ancho: '54vw' },
  },
  {
    nombre: 'frappe-de-fresa',
    ancho: 238,
    alto: 720,
    profundidad: 0.5,
    giro: 5,
    escritorio: { x: '60%', y: '80%', ancho: 'clamp(3.5rem, 5vw, 5.5rem)' },
  },
  {
    nombre: 'red-velvet',
    ancho: 596,
    alto: 537,
    profundidad: 0.34,
    giro: -5,
    escritorio: { x: '27%', y: '79%', ancho: 'clamp(7rem, 11vw, 11rem)' },
    telefono: { x: '30%', y: '75%', ancho: '24vw' },
  },
  {
    nombre: 'frappe-menta',
    ancho: 294,
    alto: 720,
    profundidad: 0.46,
    giro: -9,
    escritorio: { x: '3%', y: '42%', ancho: 'clamp(4.5rem, 6.5vw, 7rem)' },
  },
  {
    nombre: 'crepe-de-fresa',
    ancho: 720,
    alto: 714,
    profundidad: 0.74,
    giro: 24,
    escritorio: { x: '-7%', y: '62%', ancho: 'clamp(10rem, 19vw, 20rem)' },
  },
];

const tallas = ({ escritorio, telefono }: Plato) =>
  `(min-width: 48rem) ${escritorio.ancho.match(/[\d.]+vw/)?.[0]}, ${telefono?.ancho ?? '1px'}`;

const TURNOS = [2, 7, 0, 9, 4, 1, 8, 5, 3, 6];

const estiloDe = ({ profundidad, giro, escritorio, telefono }: Plato, orden: number) =>
  ({
    '--x': escritorio.x,
    '--y': escritorio.y,
    '--ancho': escritorio.ancho,
    '--xm': telefono?.x,
    '--ym': telefono?.y,
    '--anchom': telefono?.ancho,
    '--profundidad': profundidad,
    '--giro': `${giro}deg`,
    '--orden': orden,
    '--turno': TURNOS[orden],
    zIndex: Math.round(profundidad * 10),
  }) as CSSProperties;

export function EscenaDePlatos() {
  const escena = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nodo = escena.current;
    if (!nodo) return;
    if (!window.matchMedia?.('(pointer: fine)').matches) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    nodo.dataset.cursor = '';
    const caja = nodo.getBoundingClientRect();
    const meta = { x: 0, y: 0, lx: caja.width / 2, ly: caja.height * 0.46 };
    const actual = { ...meta };
    let cuadro = 0;

    function pintar() {
      cuadro = 0;
      let quieto = true;
      for (const clave of ['x', 'y', 'lx', 'ly'] as const) {
        const resto = meta[clave] - actual[clave];
        actual[clave] += resto * 0.07;
        if (Math.abs(resto) > (clave.length === 1 ? 0.001 : 0.5)) quieto = false;
      }
      nodo?.style.setProperty('--mx', actual.x.toFixed(4));
      nodo?.style.setProperty('--my', actual.y.toFixed(4));
      nodo?.style.setProperty('--lx', `${actual.lx.toFixed(1)}px`);
      nodo?.style.setProperty('--ly', `${actual.ly.toFixed(1)}px`);
      if (!quieto) cuadro = requestAnimationFrame(pintar);
    }

    function mover(evento: PointerEvent) {
      const { left, top } = nodo?.getBoundingClientRect() ?? caja;
      meta.x = (evento.clientX / window.innerWidth) * 2 - 1;
      meta.y = (evento.clientY / window.innerHeight) * 2 - 1;
      meta.lx = evento.clientX - left;
      meta.ly = evento.clientY - top;
      if (!cuadro) cuadro = requestAnimationFrame(pintar);
    }

    window.addEventListener('pointermove', mover, { passive: true });
    return () => {
      window.removeEventListener('pointermove', mover);
      cancelAnimationFrame(cuadro);
      delete nodo.dataset.cursor;
    };
  }, []);

  return (
    <div ref={escena} aria-hidden="true" className="portada-escena">
      {PLATOS.map((plato, orden) => (
        <div
          key={plato.nombre}
          className="portada-plato"
          data-solo-escritorio={plato.telefono ? undefined : ''}
          style={estiloDe(plato, orden)}
        >
          <div className="portada-plato-deriva">
            <Image
              src={`/portada/platos/${plato.nombre}.webp`}
              alt=""
              width={plato.ancho}
              height={plato.alto}
              loading="eager"
              sizes={tallas(plato)}
              onLoad={(evento) => {
                evento.currentTarget.dataset.lista = '';
              }}
              className="portada-plato-foto"
            />
          </div>
        </div>
      ))}
      <span className="portada-luz" />
    </div>
  );
}
