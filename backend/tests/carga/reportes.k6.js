import { check } from 'k6';
import { SharedArray } from 'k6/data';
import http from 'k6/http';
import { opcionesDeReportes, REPORTES } from './perfil-de-carga.ts';

const API = __ENV.API_URL ?? 'http://localhost:4000';
const NEGOCIOS = new SharedArray(
  'negocios',
  () => JSON.parse(open('./.ensayo/accesos.json')).negocios,
);
const LIMA_MS = -5 * 3_600_000;
const fecha = (dias) =>
  new Date(Date.now() + LIMA_MS + dias * 86_400_000).toISOString().slice(0, 10);
const HASTA = fecha(0);
const DESDE = fecha(1 - REPORTES.dias);

export const options = {
  ...opcionesDeReportes(),
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};

export default function () {
  const negocio = NEGOCIOS[Math.floor(Math.random() * NEGOCIOS.length)];
  const token = negocio.personal.find((persona) => persona.rol === 'administrador').token;
  const respuesta = http.get(
    `${API}/api/v1/negocios/${negocio.subdominio}/reportes/ventas?desde=${DESDE}&hasta=${HASTA}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      tags: { operacion: 'reporte', name: 'reporte' },
    },
  );
  check(respuesta, {
    'reporte con ventas': (r) => r.status === 200 && r.json('resumen.comprobantes') > 0,
  });
}

export function handleSummary(datos) {
  const salida = __ENV.SALIDA ?? 'tests/carga/.ensayo/reportes/k6.json';
  const duracion = datos.metrics['http_req_duration{operacion:reporte}']?.values ?? {};
  const errores = datos.metrics.http_req_failed?.values.rate ?? 0;
  const consultas = datos.metrics.http_reqs?.values.count ?? 0;
  const ms = (valor) => (valor === undefined ? '—' : `${Math.round(valor)} ms`);
  return {
    stdout: `\nReporte de ${REPORTES.dias} días (${DESDE} a ${HASTA}): ${consultas} consultas, mediana ${ms(duracion.med)}, p95 ${ms(duracion['p(95)'])}, p99 ${ms(duracion['p(99)'])}, máximo ${ms(duracion.max)}, errores ${(errores * 100).toFixed(2)} %\n`,
    [salida]: JSON.stringify({ desde: DESDE, hasta: HASTA, metrics: datos.metrics }),
  };
}
