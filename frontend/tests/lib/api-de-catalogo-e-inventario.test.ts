import { crearProducto, subirFoto } from '@/lib/api-de-catalogo';
import { ajustarExistencia, consultarMovimientos } from '@/lib/api-de-inventario';

const fetchSimulado = jest.fn();
const original = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = fetchSimulado;
  fetchSimulado.mockResolvedValue({ ok: true, json: async () => ({}), headers: new Headers() });
});
afterEach(() => {
  globalThis.fetch = original;
  fetchSimulado.mockReset();
});

test('envía los precios en céntimos y sube la foto como binario', async () => {
  await crearProducto('mi-carta', 'sesion', {
    seccionId: 'seccion',
    nombre: 'Limonada',
    tamanos: [{ nombre: 'Vaso', precioCentimos: 875, saboresMaximos: 0 }],
  });
  const archivo = new Blob(['foto de prueba'], { type: 'image/webp' });
  await subirFoto('mi-carta', 'sesion', 'productos/prod/foto', archivo);
  expect(fetchSimulado.mock.calls[0][0].pathname).toBe(
    '/api/v1/negocios/mi-carta/catalogo/productos',
  );
  expect(JSON.parse(fetchSimulado.mock.calls[0][1].body).tamanos[0].precioCentimos).toBe(875);
  expect(fetchSimulado.mock.calls[1][1]).toMatchObject({ method: 'PUT', body: archivo });
  expect(new Headers(fetchSimulado.mock.calls[1][1].headers).get('Content-Type')).toBe(
    'image/webp',
  );
});

test('conserva la Idempotency-Key en el reintento y pagina por id', async () => {
  const datos = { tipo: 'merma', cantidad: 2 } as const;
  for (let intento = 0; intento < 2; intento++)
    await ajustarExistencia('mi-carta', 'sesion', 'stock', 'clave-original', datos);
  for (const [, opcion] of fetchSimulado.mock.calls)
    expect(new Headers(opcion.headers).get('Idempotency-Key')).toBe('clave-original');
  await consultarMovimientos('mi-carta', 'sesion', 'stock', 'ultimo');
  expect(fetchSimulado.mock.calls[2][0].pathname).toBe(
    '/api/v1/negocios/mi-carta/inventario/stock/movimientos',
  );
  expect(fetchSimulado.mock.calls[2][0].searchParams.get('antes')).toBe('ultimo');
});
