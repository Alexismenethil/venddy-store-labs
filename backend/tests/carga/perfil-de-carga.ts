export const ESCALONES = [120, 240, 480, 960, 1500, 2000] as const;
export const PICO = 480;
export const ESCALON_EXIGIDO = 960;
export const PEDIDOS_POR_MINUTO_EN_EL_PICO = 8;

export interface Tiempos {
  subida: number;
  sostenido: number;
}
export const TIEMPOS: Tiempos = { subida: 30, sostenido: 120 };
export const TIEMPOS_CORTOS: Tiempos = { subida: 5, sostenido: 10 };

export type Rol = 'carta' | 'seguimiento' | 'cocina' | 'caja';
export const ROLES: Record<Rol, { parte: number; pausa: readonly [number, number]; exec: string }> =
  {
    carta: { parte: 0.4, pausa: [10, 14], exec: 'mirarCarta' },
    seguimiento: { parte: 0.52, pausa: [23, 27], exec: 'seguirPedido' },
    cocina: { parte: 0.04, pausa: [25, 25], exec: 'atenderCocina' },
    caja: { parte: 0.04, pausa: [25, 25], exec: 'atenderCaja' },
  };

export const OPERACIONES = [
  'carta',
  'seguimiento',
  'confirmar',
  'cocina',
  'avance',
  'caja',
  'cobro',
] as const;
export type Operacion = (typeof OPERACIONES)[number];

export const LIMITES = {
  carta: 500,
  confirmar: 1000,
  cocina: 2000,
  errores: 0.01,
  memoriaMiB: 512,
} as const;

export interface Tramo {
  escalon: number;
  tipo: 'subida' | 'sostenido';
  inicio: number;
  fin: number;
}

export function lineaDeTiempo(tiempos: Tiempos = TIEMPOS): Tramo[] {
  const paso = tiempos.subida + tiempos.sostenido;
  return ESCALONES.flatMap((escalon, i) => [
    { escalon, tipo: 'subida' as const, inicio: i * paso, fin: i * paso + tiempos.subida },
    {
      escalon,
      tipo: 'sostenido' as const,
      inicio: i * paso + tiempos.subida,
      fin: (i + 1) * paso,
    },
  ]);
}

export function etiquetaDelTramo(segundos: number, linea: readonly Tramo[]): string {
  const tramo = linea.find(({ inicio, fin }) => segundos >= inicio && segundos < fin);
  if (!tramo) return 'fin';
  return tramo.tipo === 'sostenido' ? String(tramo.escalon) : 'subida';
}

export function usuariosPorRol(usuarios: number): Record<Rol, number> {
  const roles = Object.keys(ROLES) as Rol[];
  const exactos = roles.map((rol) => usuarios * ROLES[rol].parte);
  const enteros = exactos.map(Math.floor);
  let faltan = usuarios - enteros.reduce((suma, n) => suma + n, 0);
  for (const i of exactos
    .map((valor, i) => ({ i, resto: valor - Math.floor(valor) }))
    .sort((a, b) => b.resto - a.resto)
    .map(({ i }) => i)) {
    if (faltan-- <= 0) break;
    enteros[i] = (enteros[i] ?? 0) + 1;
  }
  return Object.fromEntries(roles.map((rol, i) => [rol, enteros[i] ?? 0])) as Record<Rol, number>;
}

export function pedidosPorMinuto(usuarios: number): number {
  return Math.round((PEDIDOS_POR_MINUTO_EN_EL_PICO * usuarios) / PICO);
}

const promedio = ([minimo, maximo]: readonly [number, number]) => (minimo + maximo) / 2;

export function tasaEsperada(usuarios: number): Record<Operacion | 'total', number> {
  const roles = usuariosPorRol(usuarios);
  const confirmar = pedidosPorMinuto(usuarios) / 60;
  const tasa: Record<Operacion, number> = {
    carta: roles.carta / promedio(ROLES.carta.pausa),
    seguimiento: roles.seguimiento / promedio(ROLES.seguimiento.pausa),
    confirmar,
    cocina: roles.cocina / promedio(ROLES.cocina.pausa),
    avance: confirmar * 3,
    caja: roles.caja / promedio(ROLES.caja.pausa),
    cobro: confirmar,
  };
  return { ...tasa, total: Object.values(tasa).reduce((suma, valor) => suma + valor, 0) };
}

function etapas(tiempos: Tiempos, objetivo: (usuarios: number) => number) {
  return ESCALONES.flatMap((usuarios) => [
    { duration: `${tiempos.subida}s`, target: objetivo(usuarios) },
    { duration: `${tiempos.sostenido}s`, target: objetivo(usuarios) },
  ]);
}

export function escenarios(tiempos: Tiempos = TIEMPOS) {
  const roles = Object.entries(ROLES).map(([rol, { exec }]) => [
    rol,
    {
      executor: 'ramping-vus',
      exec,
      startVUs: 0,
      stages: etapas(tiempos, (usuarios) => usuariosPorRol(usuarios)[rol as Rol]),
      gracefulRampDown: '0s',
      gracefulStop: '5s',
    },
  ]);
  return {
    ...Object.fromEntries(roles),
    pedidos: {
      executor: 'ramping-arrival-rate',
      exec: 'confirmarPedido',
      timeUnit: '1m',
      startRate: 0,
      preAllocatedVUs: 10,
      maxVUs: 120,
      stages: etapas(tiempos, pedidosPorMinuto),
      gracefulStop: '10s',
    },
  };
}

export function umbrales(): Record<string, string[]> {
  const limite: Partial<Record<Operacion, string>> = {
    carta: `p(95)<=${LIMITES.carta}`,
    confirmar: `p(95)<=${LIMITES.confirmar}`,
  };
  return Object.fromEntries(
    ESCALONES.flatMap((escalon) => [
      ...OPERACIONES.map((operacion) => [
        `http_req_duration{escalon:${escalon},operacion:${operacion}}`,
        [limite[operacion] ?? 'p(95)>=0'],
      ]),
      [`http_req_failed{escalon:${escalon}}`, [`rate<${LIMITES.errores}`]],
      [`http_reqs{escalon:${escalon}}`, ['count>=0']],
    ]),
  );
}

export const REPORTES = {
  dias: 30,
  porSegundo: 1,
  duracion: '2m',
  p95: 3000,
  errores: 0.01,
} as const;

export function opcionesDeReportes() {
  return {
    scenarios: {
      reportes: {
        executor: 'constant-arrival-rate',
        rate: REPORTES.porSegundo,
        timeUnit: '1s',
        duration: REPORTES.duracion,
        preAllocatedVUs: 4,
        maxVUs: 20,
      },
    },
    thresholds: {
      'http_req_duration{operacion:reporte}': [`p(95)<=${REPORTES.p95}`],
      http_req_failed: [`rate<${REPORTES.errores}`],
    },
  };
}
