import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';

const UNIDADES: Record<string, number> = {
  B: 1 / 1024 ** 2,
  KiB: 1 / 1024,
  kB: 1000 / 1024 ** 2,
  MiB: 1,
  MB: 1000 ** 2 / 1024 ** 2,
  GiB: 1024,
  GB: 1000 ** 3 / 1024 ** 2,
};

export function memoriaEnMiB(uso: string): number {
  const [, cantidad = '0', unidad = 'B'] = /^\s*([\d.]+)\s*([A-Za-z]+)/.exec(uso) ?? [];
  return Number(cantidad) * (UNIDADES[unidad] ?? 0);
}

export function leerMuestra(linea: string, ms: number): string | null {
  const inicio = linea.indexOf('{');
  if (inicio < 0) return null;
  try {
    const { CPUPerc, MemUsage } = JSON.parse(linea.slice(inicio)) as Record<string, string>;
    return `${ms},${Number.parseFloat(CPUPerc ?? '0')},${memoriaEnMiB(MemUsage ?? '').toFixed(1)}`;
  } catch {
    return null;
  }
}

if (require.main === module) {
  const [contenedor, salida] = process.argv.slice(2);
  if (!contenedor || !salida) throw new Error('Uso: medir-contenedor <contenedor> <salida.csv>');
  const archivo = createWriteStream(salida);
  archivo.write('ms,cpu,memoria_mib\n');
  const stats = spawn('docker', ['stats', '--format', '{{json .}}', contenedor]);
  let resto = '';
  stats.stdout.on('data', (trozo: Buffer) => {
    const lineas = (resto + trozo.toString()).split('\n');
    resto = lineas.pop() ?? '';
    for (const linea of lineas) {
      const muestra = leerMuestra(linea, Date.now());
      if (muestra) archivo.write(`${muestra}\n`);
    }
  });
  const terminar = () => {
    stats.kill();
    archivo.end(() => process.exit(0));
  };
  process.once('SIGTERM', terminar);
  process.once('SIGINT', terminar);
}
