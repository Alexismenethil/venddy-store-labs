import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  armarResumen,
  comparacionEnMarkdown,
  compararResumenes,
  type DatosDeK6,
  type LlegadaMedida,
  type MuestraDelContenedor,
  type ResumenDelEnsayo,
  resumenEnMarkdown,
} from './resumen-del-ensayo';

export function leerContenedor(csv: string): MuestraDelContenedor[] {
  return csv
    .trim()
    .split('\n')
    .slice(1)
    .filter(Boolean)
    .map((linea) => {
      const [ms = '0', cpu = '0', memoriaMiB = '0'] = linea.split(',');
      return { ms: Number(ms), cpu: Number(cpu), memoriaMiB: Number(memoriaMiB) };
    });
}

export function leerLlegadas(jsonl: string): LlegadaMedida[] {
  return jsonl
    .split('\n')
    .filter(Boolean)
    .map((linea) => JSON.parse(linea) as LlegadaMedida);
}

const leer = (carpeta: string, archivo: string) =>
  readFile(path.join(carpeta, archivo), 'utf8').catch(() => '');

async function resumir(carpeta: string) {
  const k6 = JSON.parse(await leer(carpeta, 'k6.json')) as DatosDeK6;
  const resumen = armarResumen(
    k6,
    leerContenedor(await leer(carpeta, 'contenedor.csv')),
    leerLlegadas(await leer(carpeta, 'cocina.jsonl')),
  );
  const markdown = resumenEnMarkdown(resumen);
  await writeFile(path.join(carpeta, 'resumen.json'), `${JSON.stringify(resumen, null, 2)}\n`);
  await writeFile(path.join(carpeta, 'resumen.md'), `${markdown}\n`);
  console.info(markdown);
}

async function comparar(a: string, b: string) {
  const [primero, segundo] = (await Promise.all(
    [a, b].map(async (carpeta) => JSON.parse(await leer(carpeta, 'resumen.json'))),
  )) as [ResumenDelEnsayo, ResumenDelEnsayo];
  console.info(
    comparacionEnMarkdown(compararResumenes(primero, segundo), [
      path.basename(a),
      path.basename(b),
    ]),
  );
}

if (require.main === module) {
  const [primero, ...resto] = process.argv.slice(2);
  const tarea =
    primero === '--comparar' && resto.length === 2
      ? comparar(resto[0] as string, resto[1] as string)
      : primero
        ? resumir(primero)
        : Promise.reject(new Error('Indica la carpeta de la corrida o --comparar <a> <b>.'));
  tarea.catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
