import { check } from 'k6';
import exec from 'k6/execution';
import http from 'k6/http';

const API = __ENV.API_URL ?? 'http://localhost:4000';
const BASE = `${API}/api/v1/negocios/cafe-alameda`;
const TOKEN = __ENV.TOKEN_MESA ?? '';
const CLAVE_RAFAGA = __ENV.CLAVE_RAFAGA ?? '';
const PREFIJO = CLAVE_RAFAGA.slice(0, 24);

http.setResponseCallback(http.expectedStatuses(200, 201));

export const options = {
  scenarios: {
    confirmar: {
      executor: 'constant-arrival-rate',
      exec: 'confirmar',
      rate: 16,
      timeUnit: '1m',
      duration: '2m',
      preAllocatedVUs: 5,
      maxVUs: 10,
    },
    seguimiento: {
      executor: 'constant-arrival-rate',
      exec: 'seguir',
      rate: 20,
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 60,
      maxVUs: 80,
    },
    reintentos: {
      executor: 'shared-iterations',
      exec: 'reintentar',
      startTime: '2m5s',
      vus: 50,
      iterations: 1000,
      maxDuration: '1m',
    },
  },
  thresholds: {
    'http_req_duration{operacion:confirmar}': ['p(95)<=1000'],
    'http_req_failed{operacion:confirmar}': ['rate<0.01'],
    'http_req_failed{operacion:seguimiento}': ['rate<0.01'],
    'http_req_failed{operacion:reintentar}': ['rate==0'],
    dropped_iterations: ['count==0'],
    checks: ['rate==1'],
  },
};

function enviar(cuerpo, clave, operacion) {
  return http.post(`${BASE}/pedidos`, cuerpo, {
    headers: {
      'content-type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
      'Idempotency-Key': clave,
    },
    tags: { operacion, name: 'POST /pedidos' },
  });
}

function claveDeIteracion(iteracion) {
  return PREFIJO + (iteracion + 1).toString(16).padStart(12, '0');
}

export function setup() {
  if (!TOKEN || !CLAVE_RAFAGA.endsWith('000000000000'))
    throw new Error('Configura TOKEN_MESA y CLAVE_RAFAGA con los últimos 12 dígitos en cero.');
  const respuesta = http.get(`${BASE}/carta`);
  const producto = respuesta
    .json('secciones')
    .flatMap((seccion) => seccion.productos)
    .find(({ nombre }) => nombre === 'Capuchino');
  if (!producto) throw new Error('Falta la semilla de Café Alameda.');
  const tamano = producto.tamanos.find(({ disponible }) => disponible);
  if (!tamano) throw new Error('Falta un tamaño disponible.');
  const cuerpo = JSON.stringify({
    cliente: { nombre: 'Valeria' },
    consumo: 'mesa',
    lineas: [
      {
        productoId: producto.id,
        tamanoId: tamano.id,
        cantidad: 1,
        saborIds: [],
        toppingIds: [],
        nota: '',
      },
    ],
  });
  const confirmado = enviar(cuerpo, claveDeIteracion(999_999), 'preparacion');
  if (confirmado.status !== 201)
    throw new Error(`Preparación fallida con HTTP ${confirmado.status}.`);
  return { cuerpo, id: confirmado.json('id'), seguimiento: confirmado.json('seguimiento') };
}

export function confirmar({ cuerpo }) {
  const res = enviar(cuerpo, claveDeIteracion(exec.scenario.iterationInTest), 'confirmar');
  check(res, { 'confirmado con 201': (r) => r.status === 201 && r.json('estado') === 'recibido' });
}

export function seguir({ id, seguimiento }) {
  const res = http.get(`${BASE}/pedidos/${id}`, {
    headers: { Authorization: `Bearer ${seguimiento}` },
    tags: { operacion: 'seguimiento', name: 'GET /pedidos/{id}' },
  });
  check(res, { 'seguimiento con 200': (r) => r.status === 200 && r.json('id') === id });
}

export function reintentar({ cuerpo }) {
  const res = enviar(cuerpo, CLAVE_RAFAGA, 'reintentar');
  check(res, {
    'reintento confirmado': (r) => (r.status === 200 || r.status === 201) && Boolean(r.json('id')),
  });
}
