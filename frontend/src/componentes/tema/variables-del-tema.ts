import type { CSSProperties } from 'react';
import type { FormaDeFoto, IdDeTipografia, TemaResuelto } from '@/lib/api';

export const FUENTES_DEL_TEMA: Record<IdDeTipografia, { display: string; texto: string }> = {
  editorial: { display: 'var(--fuente-playfair-display)', texto: 'var(--fuente-montserrat)' },
  moderna: { display: 'var(--fuente-bricolage-grotesque)', texto: 'var(--fuente-inter)' },
  clasica: { display: 'var(--fuente-cormorant-garamond)', texto: 'var(--fuente-source-sans-3)' },
  redonda: { display: 'var(--fuente-fredoka)', texto: 'var(--fuente-nunito)' },
};

const RADIOS_DE_FOTO: Record<FormaDeFoto, string> = {
  arco: '9999px 9999px 0 0',
  redondeada: '1.5rem',
  recta: '0',
};

export function variablesDelTema(tema: TemaResuelto): CSSProperties {
  const colores = Object.entries(tema.colores).map(([rol, color]) => [
    `--tema-${aGuiones(rol)}`,
    color,
  ]);
  return Object.fromEntries([
    ...colores,
    ['--tema-display', FUENTES_DEL_TEMA[tema.tipografia.id].display],
    ['--tema-texto', FUENTES_DEL_TEMA[tema.tipografia.id].texto],
    ['--tema-radio-foto', RADIOS_DE_FOTO[tema.formaDeFoto]],
    ['--tema-grano', imagenDelGrano(tema.grano)],
    ['--tema-velo', String(tema.velo)],
  ]);
}

function imagenDelGrano({ color, opacidad }: TemaResuelto['grano']): string {
  if (opacidad === 0) return 'none';
  const [rojo, verde, azul] = [1, 3, 5].map((inicio) =>
    (Number.parseInt(color.slice(inicio, inicio + 2), 16) / 255).toFixed(3),
  );
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${rojo} 0 0 0 0 ${verde} 0 0 0 0 ${azul} ${opacidad} 0 0 0 0'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const aGuiones = (nombre: string) => nombre.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`);
