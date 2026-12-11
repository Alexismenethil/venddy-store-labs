import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

interface FlujoProgramado {
  on: { schedule: { cron: string }[] };
  permissions: Record<string, string>;
  jobs: Record<string, { 'timeout-minutes': number; steps: { run?: string }[] }>;
}

const DESFASE_DE_LIMA = -5;

const flujo: FlujoProgramado = parse(
  readFileSync(
    path.resolve(__dirname, '..', '..', '..', '.github', 'workflows', 'api-despierta.yml'),
    'utf8',
  ),
);

function valores(campo: string): number[] {
  return campo.split(',').flatMap((parte) => {
    const [rango = '', paso = '1'] = parte.split('/');
    const [desde = 0, hasta = desde] = rango.split('-').map(Number);
    const intervalo = Number(paso);
    return Array.from(
      { length: Math.floor((hasta - desde) / intervalo) + 1 },
      (_, indice) => desde + indice * intervalo,
    );
  });
}

test('Llamada programada a la API', () => {
  const [minutos = '', horas = '', ...resto] = (flujo.on.schedule[0]?.cron ?? '').split(' ');
  const horasEnLima = valores(horas)
    .map((hora) => (hora + 24 + DESFASE_DE_LIMA) % 24)
    .sort((a, b) => a - b);
  const trabajos = Object.values(flujo.jobs);
  const pasos = trabajos.flatMap((trabajo) => trabajo.steps);
  const direcciones = pasos.flatMap((paso) => paso.run?.match(/https?:\/\/\S+/g) ?? []);

  expect(flujo.on.schedule).toHaveLength(1);
  expect(valores(minutos)).toEqual([5, 15, 25, 35, 45, 55]);
  expect(horasEnLima).toEqual(Array.from({ length: 16 }, (_, indice) => indice + 7));
  expect(resto).toEqual(['*', '*', '*']);
  expect(flujo.on).toHaveProperty('workflow_dispatch');
  expect(flujo.permissions).toEqual({});
  expect(trabajos).toHaveLength(1);
  expect(trabajos[0]?.['timeout-minutes']).toBe(5);
  expect(pasos).toHaveLength(1);
  expect(pasos[0]?.run).toMatch(/^curl --fail /);
  expect(direcciones).toEqual(['https://venddy-store-labs-api.onrender.com/salud/en-vivo']);
});
