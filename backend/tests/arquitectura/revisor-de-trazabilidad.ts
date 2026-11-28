import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface Escenario {
  escenario: string;
  especificacion: string;
}

const ESCENARIO = /^#### Scenario:\s*(.+?)\s*$/gm;
const PRUEBA = /\b(?:test|it)\(\s*(['"`])((?:\\.|(?!\1).)+)\1/g;

export function leerEscenarios(raizOpenspec: string): Escenario[] {
  return listar(
    raizOpenspec,
    (ruta) => ruta.endsWith('/spec.md') && !ruta.includes('/archive/'),
  ).flatMap((ruta) =>
    [...readFileSync(ruta, 'utf8').matchAll(ESCENARIO)].map(([, escenario = '']) => ({
      escenario,
      especificacion: path.relative(raizOpenspec, ruta).split(path.sep).join('/'),
    })),
  );
}

export function leerNombresDePruebas(raizPruebas: string): Set<string> {
  const nombres = listar(raizPruebas, (ruta) => ruta.endsWith('.test.ts')).flatMap((ruta) =>
    [...readFileSync(ruta, 'utf8').matchAll(PRUEBA)].map(([, , nombre = '']) =>
      nombre.replace(/\\(.)/g, '$1'),
    ),
  );
  return new Set(nombres);
}

export function revisarTrazabilidad(raizOpenspec: string, raizPruebas: string): Escenario[] {
  const pruebas = leerNombresDePruebas(raizPruebas);
  return leerEscenarios(raizOpenspec).filter(({ escenario }) => !pruebas.has(escenario));
}

function listar(carpeta: string, aceptar: (ruta: string) => boolean): string[] {
  return readdirSync(carpeta, { withFileTypes: true, recursive: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => path.join(entrada.parentPath, entrada.name).split(path.sep).join('/'))
    .filter(aceptar)
    .sort();
}
