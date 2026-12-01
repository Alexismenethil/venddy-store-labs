import { readFileSync } from 'node:fs';
import path from 'node:path';
import { leerMuestra, memoriaEnMiB } from '../carga/medir-contenedor';
import {
  ESCALONES,
  escenarios,
  etiquetaDelTramo,
  lineaDeTiempo,
  opcionesDeReportes,
  REPORTES,
  ROLES,
  TIEMPOS,
  tasaEsperada,
  umbrales,
  usuariosPorRol,
} from '../carga/perfil-de-carga';
import {
  armarResumen,
  comparacionEnMarkdown,
  compararResumenes,
  type DatosDeK6,
  fraseDelQuiebre,
  resumenEnMarkdown,
} from '../carga/resumen-del-ensayo';

const leerGuion = (nombre: string) =>
  readFileSync(path.resolve(__dirname, '..', 'carga', nombre), 'utf8');
const GUION = leerGuion('escalones.k6.js');
const INICIO = 1_800_000_000_000;

interface Medicion {
  carta?: number;
  confirmar?: number;
  errores?: number;
  cocina?: number;
  memoria?: number;
  cpu?: number;
}

function corrida(porEscalon: Partial<Record<number, Medicion>> = {}) {
  const metrics: DatosDeK6['metrics'] = {};
  const contenedor = [];
  const cocina = [];
  for (const tramo of lineaDeTiempo().filter(({ tipo }) => tipo === 'sostenido')) {
    const {
      carta = 120,
      confirmar = 300,
      errores = 0,
      cocina: demora = 400,
      memoria = 180,
      cpu = 30,
    } = porEscalon[tramo.escalon] ?? {};
    const clave = (operacion: string) =>
      `http_req_duration{escalon:${tramo.escalon},operacion:${operacion}}`;
    metrics[clave('carta')] = { values: { 'p(95)': carta, max: carta * 2 } };
    metrics[clave('confirmar')] = { values: { 'p(95)': confirmar, max: confirmar * 2 } };
    metrics[clave('cobro')] = { values: { 'p(95)': 0, max: 0 } };
    metrics[`http_req_failed{escalon:${tramo.escalon}}`] = { values: { rate: errores } };
    metrics[`http_reqs{escalon:${tramo.escalon}}`] = { values: { count: tramo.escalon * 7 } };
    const medio = INICIO + ((tramo.inicio + tramo.fin) / 2) * 1000;
    contenedor.push({ ms: medio, cpu, memoriaMiB: memoria });
    cocina.push({ llegadaMs: medio, demoraMs: demora });
  }
  return armarResumen({ inicio: INICIO, tiempos: TIEMPOS, metrics }, contenedor, cocina);
}

test('Perfil de carga en el pico', () => {
  const tasa = tasaEsperada(480);
  expect(tasa.total).toBeGreaterThanOrEqual(24);
  expect(tasa.total).toBeLessThanOrEqual(36);
  const [primera, segunda] = Object.entries(tasa)
    .filter(([operacion]) => operacion !== 'total')
    .sort(([, a], [, b]) => b - a)
    .map(([operacion]) => operacion);
  expect([primera, segunda]).toEqual(['carta', 'seguimiento']);
  expect(tasa.carta).toBeCloseTo(16, 0);
  expect(tasa.seguimiento).toBeCloseTo(10, 0);
  expect(tasa.confirmar * 60).toBe(8);
});

test('Escalones del ensayo', () => {
  const configuracion = escenarios() as Record<
    string,
    { stages: { duration: string; target: number }[] }
  >;
  for (const rol of Object.keys(ROLES)) {
    const etapas = configuracion[rol]?.stages ?? [];
    expect(etapas.map(({ duration }) => duration)).toEqual(
      ESCALONES.flatMap(() => [`${TIEMPOS.subida}s`, `${TIEMPOS.sostenido}s`]),
    );
    expect(etapas.filter((_, i) => i % 2 === 1).map(({ target }) => target)).toEqual(
      ESCALONES.map((usuarios) => usuariosPorRol(usuarios)[rol as keyof typeof ROLES]),
    );
  }
  for (const usuarios of ESCALONES)
    expect(Object.values(usuariosPorRol(usuarios)).reduce((a, b) => a + b, 0)).toBe(usuarios);
  expect(configuracion.pedidos?.stages.filter((_, i) => i % 2 === 1).map((e) => e.target)).toEqual([
    2, 4, 8, 16, 25, 33,
  ]);
  const linea = lineaDeTiempo();
  expect(etiquetaDelTramo(10, linea)).toBe('subida');
  expect(etiquetaDelTramo(40, linea)).toBe('120');
  expect(etiquetaDelTramo(3 * 150 + 31, linea)).toBe('960');
  expect(etiquetaDelTramo(6 * 150, linea)).toBe('fin');
  expect(Object.keys(umbrales())).toContain('http_req_duration{escalon:960,operacion:carta}');
  expect(GUION).toContain('scenarios: escenarios(TIEMPOS_DEL_ENSAYO)');
  expect(GUION).toContain('thresholds: umbrales()');
  expect(GUION).toMatch(/exec\.vu\.metrics\.tags\.escalon = etiquetaDelTramo/);
  expect(GUION).toContain('tags: { operacion, name: operacion }');
  expect(GUION.match(/http\.(?:get|post|put|request)\(/g)).toHaveLength(2);
});

test('Pico doble con los límites de EQ04', () => {
  const resumen = corrida({ 960: { carta: 620 } });
  const pico = resumen.escalones.find(({ usuarios }) => usuarios === 960);
  expect(pico?.cumple).toBe(false);
  expect(pico?.limites).toEqual([
    { limite: 'carta', valor: 620, maximo: 500, cumple: false },
    { limite: 'confirmar', valor: 300, maximo: 1000, cumple: true },
    { limite: 'cocina', valor: 400, maximo: 2000, cumple: true },
    { limite: 'errores', valor: 0, maximo: 0.01, cumple: true },
    { limite: 'memoria', valor: 180, maximo: 512, cumple: true },
  ]);
  expect(resumenEnMarkdown(resumen)).toContain('| 960 (pico doble) |');
  expect(pico?.p95.cobro).toBeUndefined();
});

test('Quiebre señalado en el resumen', () => {
  const resumen = corrida({ 1500: { errores: 0.015 }, 2000: { errores: 0.2, carta: 900 } });
  expect(resumen.quiebre).toBe(1500);
  expect(fraseDelQuiebre(resumen)).toBe('Punto de quiebre: 1 500 usuarios, por errores.');
});

test('Ensayo sin quiebre', () => {
  const resumen = corrida();
  expect(resumen.quiebre).toBeNull();
  expect(resumen.escalones.every(({ cumple }) => cumple)).toBe(true);
  expect(fraseDelQuiebre(resumen)).toBe(
    'Ningún escalón incumplió los límites de EQ04 hasta 2 000 usuarios.',
  );
});

test('Ganancia al duplicar recursos', () => {
  const comparacion = compararResumenes(
    corrida({ 1500: { carta: 700, errores: 0.03 }, 2000: { carta: 1400 } }),
    corrida({ 1500: { carta: 240 }, 2000: { carta: 380 } }),
  );
  expect(comparacion.quiebres).toEqual({ a: 1500, b: null });
  const markdown = comparacionEnMarkdown(comparacion, ['base', 'un-cpu']);
  expect(markdown).toContain('| 1 500 | 700 ms → 240 ms | 300 ms → 300 ms | 3.00 % → 0.00 % |');
  expect(markdown).toContain('Punto de quiebre: base 1 500 → un-cpu ninguno.');
});

test('Carta con y sin caché bajo carga', () => {
  const markdown = comparacionEnMarkdown(
    compararResumenes(
      corrida({ 960: { carta: 90, cpu: 31 } }),
      corrida({ 960: { carta: 260, cpu: 47 } }),
    ),
    ['base', 'sin-cache'],
  );
  expect(markdown).toContain('| 960 | 90 ms → 260 ms |');
  expect(markdown).toContain('| 31.0 % → 47.0 % |');
});

test('Muestras del contenedor en MiB', () => {
  expect(memoriaEnMiB('512MiB / 1GiB')).toBe(512);
  expect(memoriaEnMiB('1.5GiB / 2GiB')).toBe(1536);
  expect(leerMuestra('\u001b[H{"CPUPerc":"23.40%","MemUsage":"120.5MiB / 512MiB"}', 1000)).toBe(
    '1000,23.4,120.5',
  );
  expect(leerMuestra('\u001b[J', 1000)).toBeNull();
});

test('Umbrales del ensayo de reportes', () => {
  const { scenarios, thresholds } = opcionesDeReportes();
  expect(REPORTES.dias).toBe(30);
  expect(scenarios.reportes).toMatchObject({
    executor: 'constant-arrival-rate',
    rate: 1,
    timeUnit: '1s',
    duration: '2m',
  });
  expect(thresholds).toEqual({
    'http_req_duration{operacion:reporte}': ['p(95)<=3000'],
    http_req_failed: ['rate<0.01'],
  });
  const guion = leerGuion('reportes.k6.js');
  expect(guion).toContain('...opcionesDeReportes()');
  expect(guion).toContain('const DESDE = fecha(1 - REPORTES.dias);');
  expect(guion).toMatch(/\/reportes\/ventas\?desde=\$\{DESDE\}&hasta=\$\{HASTA\}/);
  expect(guion).toContain("tags: { operacion: 'reporte', name: 'reporte' }");
});
