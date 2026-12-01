import {
  ESCALON_EXIGIDO,
  ESCALONES,
  LIMITES,
  lineaDeTiempo,
  OPERACIONES,
  type Operacion,
  type Tiempos,
} from './perfil-de-carga';

export interface DatosDeK6 {
  inicio: number;
  tiempos: Tiempos;
  metrics: Record<string, { values: Record<string, number> } | undefined>;
}
export interface MuestraDelContenedor {
  ms: number;
  cpu: number;
  memoriaMiB: number;
}
export interface LlegadaMedida {
  llegadaMs: number;
  demoraMs: number;
}

type Limite = 'carta' | 'confirmar' | 'cocina' | 'errores' | 'memoria';
export interface LimiteEvaluado {
  limite: Limite;
  valor: number | null;
  maximo: number;
  cumple: boolean | null;
}
export interface ResumenDeEscalon {
  usuarios: number;
  solicitudesPorSegundo: number;
  p95: Partial<Record<Operacion, number>>;
  errores: number | null;
  cocinaP95: number | null;
  avisos: number;
  cpuMax: number | null;
  memoriaMaxMiB: number | null;
  limites: LimiteEvaluado[];
  cumple: boolean;
}
export interface ResumenDelEnsayo {
  escalones: ResumenDeEscalon[];
  quiebre: number | null;
}

export function percentil(valores: readonly number[], p: number): number | null {
  if (valores.length === 0) return null;
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.min(orden.length - 1, Math.ceil((p / 100) * orden.length) - 1)] ?? null;
}

const maximo = (valores: number[]) => (valores.length > 0 ? Math.max(...valores) : null);

function evaluar(limite: Limite, valor: number | null, tope: number, estricto = false) {
  const cumple = valor === null ? null : estricto ? valor < tope : valor <= tope;
  return { limite, valor, maximo: tope, cumple };
}

export function armarResumen(
  k6: DatosDeK6,
  contenedor: readonly MuestraDelContenedor[],
  cocina: readonly LlegadaMedida[],
): ResumenDelEnsayo {
  const tramos = lineaDeTiempo(k6.tiempos).filter(({ tipo }) => tipo === 'sostenido');
  const escalones = tramos.map(({ escalon, inicio, fin }) => {
    const dentro = (ms: number) => ms >= k6.inicio + inicio * 1000 && ms < k6.inicio + fin * 1000;
    const valor = (nombre: string, campo: string) => k6.metrics[nombre]?.values[campo] ?? null;
    const p95 = Object.fromEntries(
      OPERACIONES.flatMap((operacion) => {
        const nombre = `http_req_duration{escalon:${escalon},operacion:${operacion}}`;
        const dato = valor(nombre, 'max') ? valor(nombre, 'p(95)') : null;
        return dato === null ? [] : [[operacion, dato]];
      }),
    ) as Partial<Record<Operacion, number>>;
    const errores = valor(`http_req_failed{escalon:${escalon}}`, 'rate');
    const demoras = cocina.filter(({ llegadaMs }) => dentro(llegadaMs)).map((l) => l.demoraMs);
    const muestras = contenedor.filter(({ ms }) => dentro(ms));
    const cocinaP95 = percentil(demoras, 95);
    const memoriaMaxMiB = maximo(muestras.map(({ memoriaMiB }) => memoriaMiB));
    const limites = [
      evaluar('carta', p95.carta ?? null, LIMITES.carta),
      evaluar('confirmar', p95.confirmar ?? null, LIMITES.confirmar),
      evaluar('cocina', cocinaP95, LIMITES.cocina),
      evaluar('errores', errores, LIMITES.errores, true),
      evaluar('memoria', memoriaMaxMiB, LIMITES.memoriaMiB, true),
    ];
    return {
      usuarios: escalon,
      solicitudesPorSegundo:
        (valor(`http_reqs{escalon:${escalon}}`, 'count') ?? 0) / k6.tiempos.sostenido,
      p95,
      errores,
      cocinaP95,
      avisos: demoras.length,
      cpuMax: maximo(muestras.map(({ cpu }) => cpu)),
      memoriaMaxMiB,
      limites,
      cumple: limites.every(({ cumple }) => cumple !== false),
    };
  });
  return { escalones, quiebre: escalones.find(({ cumple }) => !cumple)?.usuarios ?? null };
}

const ms = (valor: number | null | undefined) =>
  valor === null || valor === undefined ? '—' : `${Math.round(valor)} ms`;
const porcentaje = (valor: number | null) =>
  valor === null ? '—' : `${(valor * 100).toFixed(2)} %`;
const cpu = (valor: number | null) => (valor === null ? '—' : `${valor.toFixed(1)} %`);
const mib = (valor: number | null) => (valor === null ? '—' : `${Math.round(valor)} MiB`);
const usuarios = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function fraseDelQuiebre({ quiebre, escalones }: ResumenDelEnsayo): string {
  if (quiebre === null)
    return `Ningún escalón incumplió los límites de EQ04 hasta ${usuarios(ESCALONES.at(-1) ?? 0)} usuarios.`;
  const escalon = escalones.find((e) => e.usuarios === quiebre);
  const causas = escalon?.limites.filter(({ cumple }) => cumple === false).map((l) => l.limite);
  return `Punto de quiebre: ${usuarios(quiebre)} usuarios, por ${causas?.join(', ')}.`;
}

export function resumenEnMarkdown(resumen: ResumenDelEnsayo): string {
  const filas = resumen.escalones.map(
    (e) =>
      `| ${usuarios(e.usuarios)}${e.usuarios === ESCALON_EXIGIDO ? ' (pico doble)' : ''} | ${e.solicitudesPorSegundo.toFixed(1)} | ${ms(e.p95.carta)} | ${ms(e.p95.confirmar)} | ${ms(e.cocinaP95)} | ${porcentaje(e.errores)} | ${cpu(e.cpuMax)} | ${mib(e.memoriaMaxMiB)} | ${e.cumple ? 'Cumple' : 'No cumple'} |`,
  );
  return [
    '| Usuarios | Solicitudes/s | Carta p95 | Confirmar p95 | Llegada a cocina p95 | Errores | CPU máx. | Memoria máx. | EQ04 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---|',
    ...filas,
    '',
    fraseDelQuiebre(resumen),
  ].join('\n');
}

export interface FilaComparada {
  usuarios: number;
  a: ResumenDeEscalon | undefined;
  b: ResumenDeEscalon | undefined;
}

export function compararResumenes(a: ResumenDelEnsayo, b: ResumenDelEnsayo) {
  const filas: FilaComparada[] = ESCALONES.map((n) => ({
    usuarios: n,
    a: a.escalones.find(({ usuarios: u }) => u === n),
    b: b.escalones.find(({ usuarios: u }) => u === n),
  }));
  return { filas, quiebres: { a: a.quiebre, b: b.quiebre } };
}

export function comparacionEnMarkdown(
  { filas, quiebres }: ReturnType<typeof compararResumenes>,
  [nombreA, nombreB]: [string, string],
): string {
  const par = <T>(a: T, b: T, formato: (v: T) => string) => `${formato(a)} → ${formato(b)}`;
  return [
    `| Usuarios | Carta p95 | Confirmar p95 | Errores | CPU máx. | Memoria máx. |`,
    '|---|---:|---:|---:|---:|---:|',
    ...filas.map(
      ({ usuarios: n, a, b }) =>
        `| ${usuarios(n)} | ${par(a?.p95.carta ?? null, b?.p95.carta ?? null, ms)} | ${par(a?.p95.confirmar ?? null, b?.p95.confirmar ?? null, ms)} | ${par(a?.errores ?? null, b?.errores ?? null, porcentaje)} | ${par(a?.cpuMax ?? null, b?.cpuMax ?? null, cpu)} | ${par(a?.memoriaMaxMiB ?? null, b?.memoriaMaxMiB ?? null, mib)} |`,
    ),
    '',
    `Punto de quiebre: ${nombreA} ${quiebres.a === null ? 'ninguno' : usuarios(quiebres.a)} → ${nombreB} ${quiebres.b === null ? 'ninguno' : usuarios(quiebres.b)}.`,
  ].join('\n');
}
