import { consultarReporte, descargarReporte } from '@/lib/api-de-reportes';
import { ErrorDeLaApi } from '@/lib/cliente-http';

const fetchSimulado = jest.fn();
const original = globalThis.fetch;
const periodo = { desde: '2026-11-25', hasta: '2026-12-01' };

beforeEach(() => {
  globalThis.fetch = fetchSimulado;
});
afterEach(() => {
  globalThis.fetch = original;
  fetchSimulado.mockReset();
});

test('pide el reporte del período con la sesión', async () => {
  fetchSimulado.mockResolvedValue({ ok: true, status: 200, json: async () => ({ desde: 'x' }) });
  await consultarReporte('cafe-alameda', 'sesion', periodo);
  const [url, opciones] = fetchSimulado.mock.calls[0];
  expect(url.pathname).toBe('/api/v1/negocios/cafe-alameda/reportes/ventas');
  expect(Object.fromEntries(url.searchParams)).toEqual(periodo);
  expect(new Headers(opciones.headers).get('Authorization')).toBe('Bearer sesion');
});

test('descarga el CSV como archivo con el nombre del período', async () => {
  const archivo = new Blob(['fecha,hora'], { type: 'text/csv' });
  fetchSimulado.mockResolvedValue({ ok: true, status: 200, blob: async () => archivo });
  const descarga = await descargarReporte('cafe-alameda', 'sesion', periodo);
  const [url, opciones] = fetchSimulado.mock.calls[0];
  expect(url.pathname).toBe('/api/v1/negocios/cafe-alameda/reportes/ventas.csv');
  expect(new Headers(opciones.headers).get('Authorization')).toBe('Bearer sesion');
  expect(descarga).toEqual({ nombre: 'ventas-cafe-alameda-2026-11-25-2026-12-01.csv', archivo });
});

test('un rango no válido llega como problema de la API', async () => {
  fetchSimulado.mockResolvedValue({
    ok: false,
    status: 422,
    headers: new Headers(),
    json: async () => ({ type: 'rango-no-valido', title: 'Rango no válido', status: 422 }),
  });
  const intento = descargarReporte('cafe-alameda', 'sesion', periodo);
  await expect(intento).rejects.toBeInstanceOf(ErrorDeLaApi);
  await expect(intento).rejects.toMatchObject({ estado: 422 });
});
