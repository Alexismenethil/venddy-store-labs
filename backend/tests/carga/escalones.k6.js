import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import http from 'k6/http';
import {
  ESCALONES,
  escenarios,
  etiquetaDelTramo,
  lineaDeTiempo,
  ROLES,
  TIEMPOS,
  TIEMPOS_CORTOS,
  umbrales,
} from './perfil-de-carga.ts';

const API = __ENV.API_URL ?? 'http://localhost:4000';
const TIEMPOS_DEL_ENSAYO = __ENV.CORTO === '1' ? TIEMPOS_CORTOS : TIEMPOS;
const LINEA = lineaDeTiempo(TIEMPOS_DEL_ENSAYO);
const NEGOCIOS = new SharedArray(
  'negocios',
  () => JSON.parse(open('./.ensayo/accesos.json')).negocios,
);
const COMUNES = http.expectedStatuses(200, 201);
const DEL_PERSONAL = http.expectedStatuses(200, 201, 204, 409, 422);

export const options = {
  scenarios: escenarios(TIEMPOS_DEL_ENSAYO),
  thresholds: umbrales(),
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
  setupTimeout: '2m',
};

const ruta = (negocio) => `/api/v1/negocios/${negocio.subdominio}`;
const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
const pausa = ([minimo, maximo]) => sleep(minimo + Math.random() * (maximo - minimo));
const negocioDelUsuario = () => NEGOCIOS[exec.vu.idInTest % NEGOCIOS.length];
const tokenDe = (negocio, rol) => negocio.personal.find((persona) => persona.rol === rol).token;

function solicitar(operacion, metodo, destino, { cuerpo, token, clave, esperados = COMUNES } = {}) {
  exec.vu.metrics.tags.escalon = etiquetaDelTramo(
    (Date.now() - exec.scenario.startTime) / 1000,
    LINEA,
  );
  const headers = { 'content-type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (clave) headers['Idempotency-Key'] = clave;
  return http.request(metodo, `${API}${destino}`, cuerpo ? JSON.stringify(cuerpo) : null, {
    headers,
    responseCallback: esperados,
    tags: { operacion, name: operacion },
  });
}

function pedidoDe(negocio) {
  const controlado = negocio.productos.find((producto) => producto.controlado);
  const libres = negocio.productos.filter((producto) => !producto.controlado);
  const lineas = Math.random() < 0.25 && controlado ? [controlado] : [azar(libres)];
  if (Math.random() < 0.5) lineas.push(azar(libres));
  return {
    cliente: { nombre: 'Valeria' },
    consumo: 'mesa',
    lineas: lineas.map(({ productoId, tamanoId }) => ({
      productoId,
      tamanoId,
      cantidad: 1 + Math.floor(Math.random() * 2),
      saborIds: [],
      toppingIds: [],
      nota: '',
    })),
  };
}

export function setup() {
  const seguimientos = [];
  for (const negocio of NEGOCIOS) {
    for (const mesa of negocio.mesas.slice(0, 2)) {
      const respuesta = http.post(
        `${API}${ruta(negocio)}/pedidos`,
        JSON.stringify(pedidoDe(negocio)),
        {
          headers: {
            'content-type': 'application/json',
            Authorization: `Bearer ${mesa.token}`,
            'Idempotency-Key': crypto.randomUUID(),
          },
          tags: { operacion: 'preparacion' },
        },
      );
      if (respuesta.status !== 201)
        throw new Error(`Preparación fallida en ${negocio.subdominio}: HTTP ${respuesta.status}.`);
      seguimientos.push({
        subdominio: negocio.subdominio,
        id: respuesta.json('id'),
        clave: respuesta.json('seguimiento'),
      });
    }
  }
  return { seguimientos, inicio: Date.now() };
}

export function mirarCarta() {
  const respuesta = solicitar('carta', 'GET', `${ruta(negocioDelUsuario())}/carta`);
  check(respuesta, { 'carta 200': (r) => r.status === 200 });
  pausa(ROLES.carta.pausa);
}

export function seguirPedido({ seguimientos }) {
  const pedido = seguimientos[exec.vu.idInTest % seguimientos.length];
  const respuesta = solicitar(
    'seguimiento',
    'GET',
    `/api/v1/negocios/${pedido.subdominio}/pedidos/${pedido.id}`,
    { token: pedido.clave },
  );
  check(respuesta, { 'seguimiento 200': (r) => r.status === 200 });
  pausa(ROLES.seguimiento.pausa);
}

export function atenderCocina() {
  const negocio = negocioDelUsuario();
  const token = tokenDe(negocio, 'preparacion');
  const tablero = solicitar('cocina', 'GET', `${ruta(negocio)}/cocina`, { token });
  if (tablero.status === 200) {
    const comandas = tablero.json('comandas') ?? [];
    const nuevas = comandas.filter((comanda) => comanda.vistaEn === null).slice(0, 100);
    const pendiente = comandas.find((comanda) => comanda.estado === 'pendiente');
    const lista = comandas.find((comanda) => comanda.estadoPedido === 'listo');
    const opciones = { token, esperados: DEL_PERSONAL };
    if (nuevas.length > 0)
      solicitar('avance', 'POST', `${ruta(negocio)}/cocina/vistas`, {
        ...opciones,
        cuerpo: { comandaIds: nuevas.map(({ id }) => id) },
      });
    if (pendiente)
      solicitar('avance', 'PUT', `${ruta(negocio)}/cocina/comandas/${pendiente.id}/estado`, {
        ...opciones,
        cuerpo: { estado: 'lista' },
      });
    if (lista)
      solicitar('avance', 'POST', `${ruta(negocio)}/cocina/pedidos/${lista.pedidoId}/entrega`, {
        ...opciones,
      });
  }
  pausa(ROLES.cocina.pausa);
}

export function atenderCaja() {
  const negocio = negocioDelUsuario();
  const token = tokenDe(negocio, 'caja');
  const cuentas = solicitar('caja', 'GET', `${ruta(negocio)}/caja/cuentas`, { token });
  if (cuentas.status === 200) {
    const cuenta = (cuentas.json('cuentas') ?? []).find((c) =>
      c.pedidos.every((pedido) => pedido.estado === 'entregado'),
    );
    if (cuenta)
      solicitar('cobro', 'POST', `${ruta(negocio)}/caja/cobros`, {
        token,
        clave: crypto.randomUUID(),
        esperados: DEL_PERSONAL,
        cuerpo: {
          pedidoIds: cuenta.pedidos.map(({ id }) => id),
          totalCentimos: cuenta.totalCentimos,
          pagos: [
            {
              medio: 'efectivo',
              montoCentimos: cuenta.totalCentimos,
              recibidoCentimos: cuenta.totalCentimos,
            },
          ],
        },
      });
  }
  pausa(ROLES.caja.pausa);
}

export function confirmarPedido() {
  const negocio = azar(NEGOCIOS);
  const respuesta = solicitar('confirmar', 'POST', `${ruta(negocio)}/pedidos`, {
    token: azar(negocio.mesas).token,
    clave: crypto.randomUUID(),
    cuerpo: pedidoDe(negocio),
  });
  check(respuesta, { 'pedido confirmado': (r) => r.status === 201 });
}

export function handleSummary(datos) {
  const salida = __ENV.SALIDA ?? 'tests/carga/.ensayo/k6.json';
  const lineas = ESCALONES.map((escalon) => {
    const total = datos.metrics[`http_reqs{escalon:${escalon}}`]?.values.count ?? 0;
    const errores = datos.metrics[`http_req_failed{escalon:${escalon}}`]?.values.rate ?? 0;
    const carta = datos.metrics[`http_req_duration{escalon:${escalon},operacion:carta}`];
    return `${escalon} usuarios: ${(total / TIEMPOS_DEL_ENSAYO.sostenido).toFixed(1)} solicitudes/s, carta p95 ${carta?.values['p(95)']?.toFixed(1) ?? '—'} ms, errores ${(errores * 100).toFixed(2)} %`;
  });
  return {
    stdout: `\n${lineas.join('\n')}\n`,
    [salida]: JSON.stringify({
      inicio: datos.setup_data?.inicio,
      tiempos: TIEMPOS_DEL_ENSAYO,
      metrics: datos.metrics,
    }),
  };
}
