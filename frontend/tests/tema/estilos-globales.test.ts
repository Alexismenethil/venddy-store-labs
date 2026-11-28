import { readFileSync } from 'node:fs';
import path from 'node:path';
import { aGuiones, paleta } from '../ayuda/temas';

const estilos = readFileSync(path.join(__dirname, '../../src/app/globals.css'), 'utf8');

function bloque(inicio: string): string {
  const desde = estilos.indexOf(inicio);
  if (desde === -1) return '';
  let profundidad = 0;
  for (let indice = estilos.indexOf('{', desde); indice < estilos.length; indice++) {
    if (estilos[indice] === '{') profundidad++;
    if (estilos[indice] === '}' && --profundidad === 0) return estilos.slice(desde, indice + 1);
  }
  return '';
}

describe('Accesibilidad básica', () => {
  test('Movimiento reducido', () => {
    const regla = bloque('@media (prefers-reduced-motion: reduce)');

    expect(regla).toMatch(/animation-duration: 0\.01ms/);
    expect(regla).toMatch(/animation-iteration-count: 1/);
    expect(regla).toMatch(/transition-duration: 0\.01ms/);
    expect(regla).toMatch(/scroll-behavior: auto/);
  });
});

describe('Tokens del tema', () => {
  test('cada rol del tema tiene su utilidad y Venddy es el valor por defecto', () => {
    const utilidades = bloque('@theme inline');
    const raiz = bloque(':root');

    for (const [rol, color] of Object.entries(paleta('venddy').tema.colores)) {
      expect(utilidades).toContain(`--color-${aGuiones(rol)}: var(--tema-${aGuiones(rol)});`);
      expect(raiz).toContain(`--tema-${aGuiones(rol)}: ${color.toLowerCase()};`);
    }
    expect(utilidades).toContain('--font-display: var(--tema-display);');
    expect(utilidades).toContain('--radius-foto: var(--tema-radio-foto);');
  });
});
