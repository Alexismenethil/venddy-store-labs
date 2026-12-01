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

export function leerNombresDePruebas(raicesDePruebas: string[]): Set<string> {
  const nombres = raicesDePruebas
    .flatMap((raiz) => listar(raiz, (ruta) => /(?:\.test\.tsx?|\.spec\.ts)$/.test(ruta)))
    .flatMap((ruta) =>
      [...readFileSync(ruta, 'utf8').matchAll(PRUEBA)].map(([, , nombre = '']) =>
        nombre.replace(/\\(.)/g, '$1'),
      ),
    );
  const carpetas = raicesDePruebas
    .flatMap((raiz) => listar(raiz, (ruta) => ruta.endsWith('.postman_collection.json')))
    .flatMap((ruta) => {
      const { item = [] } = JSON.parse(readFileSync(ruta, 'utf8')) as { item?: { name: string }[] };
      return item.map(({ name }) => name);
    });
  return new Set([...nombres, ...carpetas]);
}

export function revisarTrazabilidad(raizOpenspec: string, raicesDePruebas: string[]): Escenario[] {
  const pruebas = leerNombresDePruebas(raicesDePruebas);
  return leerEscenarios(raizOpenspec).filter(({ escenario }) => !pruebas.has(escenario));
}

function listar(carpeta: string, aceptar: (ruta: string) => boolean): string[] {
  return readdirSync(carpeta, { withFileTypes: true, recursive: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => path.join(entrada.parentPath, entrada.name).split(path.sep).join('/'))
    .filter(aceptar)
    .sort();
}
