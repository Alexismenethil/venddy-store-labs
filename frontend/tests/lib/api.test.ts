/** @jest-environment node */
import { consultarCarta, ErrorDeLaApi, previsualizarTema } from '@/lib/api';
import { paletas, vistaPreviaConAjuste } from '../ayuda/temas';

const responder = (cuerpo: unknown, status = 200) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(cuerpo, { status }));

afterEach(() => jest.restoreAllMocks());

describe('Cliente de la API', () => {
  test('consulta las paletas sin caché en la API configurada', async () => {
    jest.replaceProperty(process, 'env', { ...process.env, API_URL: 'http://127.0.0.1:4310' });
    const fetch = responder({ paletas });

    await jest.isolateModulesAsync(async () => {
      const { consultarPaletas } = await import('@/lib/api');
      await expect(consultarPaletas()).resolves.toEqual(paletas);
    });

    const [url, opciones] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe('http://127.0.0.1:4310/api/v1/temas/paletas');
    expect(opciones).toMatchObject({ cache: 'no-store' });
  });

  test('envía las preferencias a la vista previa como JSON', async () => {
    const fetch = responder(vistaPreviaConAjuste);
    const preferencias = { paleta: 'venddy', colores: { marca: '#F5C518' } } as const;

    await expect(previsualizarTema(preferencias)).resolves.toEqual(vistaPreviaConAjuste);
    const [url, opciones] = fetch.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe('/api/v1/temas/vista-previa');
    expect(opciones).toMatchObject({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(preferencias),
    });
  });

  test('convierte un problema de la API en un error con su estado', async () => {
    const problema = {
      type: 'https://venddy.store/problemas/solicitud-invalida',
      title: 'Solicitud inválida',
      status: 400,
      codigo: 'solicitud-invalida',
      idSolicitud: 'abc',
    };
    responder(problema, 400);

    const error = await previsualizarTema({ tipografia: 'editorial' }).catch((causa) => causa);
    expect(error).toBeInstanceOf(ErrorDeLaApi);
    expect(error).toMatchObject({ estado: 400, problema, message: 'Solicitud inválida' });
  });
});

describe('Carta pública', () => {
  test('consulta la carta del subdominio con la API y sin caché', async () => {
    const carta = { negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' } };
    const fetch = responder(carta);
    await expect(consultarCarta('dulce-portal')).resolves.toEqual(carta);
    const [url, opciones] = fetch.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe('/api/v1/negocios/dulce-portal/carta');
    expect(opciones).toMatchObject({ cache: 'no-store' });
  });

  test('conserva el 404 de la API', async () => {
    responder({}, 404);
    await expect(consultarCarta('inexistente')).rejects.toMatchObject({ estado: 404 });
  });

  test('cancela la consulta al vencer el plazo', async () => {
    const controlador = new AbortController();
    jest.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(controlador.signal);
    jest.spyOn(globalThis, 'fetch').mockImplementationOnce(
      (_url, opciones) =>
        new Promise((_resolver, rechazar) => {
          opciones?.signal?.addEventListener('abort', () => rechazar(opciones.signal?.reason));
        }),
    );
    const pendiente = consultarCarta('dulce-portal');
    const vencido = new DOMException('Plazo vencido', 'TimeoutError');
    controlador.abort(vencido);
    await expect(pendiente).rejects.toBe(vencido);
    expect(AbortSignal.timeout).toHaveBeenCalledWith(5000);
  });
});

describe('Pedido QR', () => {
  test('envía el token y la clave solo en cabeceras', async () => {
    const fetch = responder({ id: 'pedido-confirmado' }, 201);
    const { registrarPedido } = await import('@/lib/api');
    await registrarPedido('dulce-portal', 'token-ficticio', 'clave-ficticia', {
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [],
    });
    const [url, opciones] = fetch.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe('/api/v1/negocios/dulce-portal/pedidos');
    expect(String(url)).not.toMatch(/token-ficticio|clave-ficticia/);
    expect(opciones).toMatchObject({
      headers: {
        Authorization: 'Bearer token-ficticio',
        'Idempotency-Key': 'clave-ficticia',
        'content-type': 'application/json',
      },
    });
    expect(opciones?.body).toBe('{"cliente":{"nombre":"Valeria"},"consumo":"mesa","lineas":[]}');
  });

  test.each([409, 422])('mantiene el problema %i devuelto por el envío', async (estado) => {
    responder({ lineas: [{ indice: 0, motivo: 'stock-insuficiente' }] }, estado);
    const { registrarPedido } = await import('@/lib/api');
    await expect(
      registrarPedido('dulce-portal', 'token', 'clave', {
        cliente: { nombre: 'Valeria' },
        consumo: 'mesa',
        lineas: [],
      }),
    ).rejects.toMatchObject({
      estado,
      problema: { lineas: [{ indice: 0, motivo: 'stock-insuficiente' }] },
    });
  });

  test('confirma con un plazo de diez segundos y usa Bearer en las consultas', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}));
    const plazo = jest.spyOn(AbortSignal, 'timeout');
    const { registrarPedido, verificarMesa, consultarPedido } = await import('@/lib/api');
    await registrarPedido('dulce-portal', 'mesa', 'clave', {
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [],
    });
    await verificarMesa('dulce-portal', 'mesa');
    await consultarPedido('dulce-portal', 'pedido', 'seguimiento');
    expect(plazo.mock.calls).toEqual([[10000], [5000], [5000]]);
    expect(fetch.mock.calls[1]?.[1]?.headers).toEqual({ Authorization: 'Bearer mesa' });
    expect(fetch.mock.calls[2]?.[1]?.headers).toEqual({ Authorization: 'Bearer seguimiento' });
  });
});

describe('API del personal', () => {
  test('usa Bearer en el panel y conserva el 401 de revocación', async () => {
    const fetch = responder({ codigo: 'sesion-no-valida' }, 401);
    const { consultarSesionPersonal } = await import('@/lib/api');
    await expect(
      consultarSesionPersonal('dulce-portal', 'sesion-demostracion'),
    ).rejects.toMatchObject({ estado: 401 });
    expect(fetch.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: 'Bearer sesion-demostracion',
    });
    expect(String(fetch.mock.calls[0]?.[0])).not.toContain('sesion-demostracion');
  });

  test('conserva Retry-After sin poner el PIN en la URL y acepta un cierre 204', async () => {
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        Response.json(
          { codigo: 'acceso-bloqueado' },
          { status: 429, headers: { 'retry-after': '720' } },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { cerrarSesionPersonal, iniciarSesionPersonal } = await import('@/lib/api');
    await expect(iniciarSesionPersonal('dulce-portal', 'ana', '123456')).rejects.toMatchObject({
      estado: 429,
      reintentarEn: 720,
    });
    expect(String(fetch.mock.calls[0]?.[0])).not.toContain('123456');
    expect(fetch.mock.calls[0]?.[1]?.body).toEqual(
      JSON.stringify({ personalId: 'ana', pin: '123456' }),
    );
    await expect(cerrarSesionPersonal('dulce-portal', 'sesion')).resolves.toBeUndefined();
  });
});

test('Cocina usa Bearer y conserva los nombres de las rutas', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}));
  const {
    listarEstaciones,
    crearEstacion,
    cambiarEstacion,
    consultarTablero,
    marcarComandasVistas,
    cambiarComanda,
    entregarPedido,
  } = await import('@/lib/api');
  await listarEstaciones('dulce-portal', 'sesion');
  await crearEstacion('dulce-portal', 'sesion', 'Cocina');
  await cambiarEstacion('dulce-portal', 'sesion', 'una', { seccionIds: ['bebidas'] });
  await consultarTablero('dulce-portal', 'sesion');
  await marcarComandasVistas('dulce-portal', 'sesion', ['una']);
  await cambiarComanda('dulce-portal', 'sesion', 'una', 'lista');
  await entregarPedido('dulce-portal', 'sesion', 'uno');
  expect(
    fetch.mock.calls.map(([url, opciones]) => [
      new URL(String(url)).pathname.replace('/api/v1/negocios/dulce-portal', ''),
      opciones?.method,
      new Headers(opciones?.headers).get('Authorization'),
      opciones?.cache,
    ]),
  ).toEqual([
    ['/estaciones', 'GET', 'Bearer sesion', 'no-store'],
    ['/estaciones', 'POST', 'Bearer sesion', 'no-store'],
    ['/estaciones/una', 'PATCH', 'Bearer sesion', 'no-store'],
    ['/cocina', 'GET', 'Bearer sesion', 'no-store'],
    ['/cocina/vistas', 'POST', 'Bearer sesion', 'no-store'],
    ['/cocina/comandas/una/estado', 'PUT', 'Bearer sesion', 'no-store'],
    ['/cocina/pedidos/uno/entrega', 'POST', 'Bearer sesion', 'no-store'],
  ]);
});

test('El reintento de caja conserva Idempotency-Key en la cabecera', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}));
  const { cobrarCuenta, consultarCuentas } = await import('@/lib/api-de-caja');
  const solicitud = {
    pedidoIds: ['uno'],
    totalCentimos: 1200,
    pagos: [{ medio: 'yape' as const, montoCentimos: 1200 }],
  };
  await consultarCuentas('dulce-portal', 'sesion-ficticia');
  await cobrarCuenta('dulce-portal', 'sesion-ficticia', 'clave-ficticia', solicitud);
  await cobrarCuenta('dulce-portal', 'sesion-ficticia', 'clave-ficticia', solicitud);
  expect(
    fetch.mock.calls.slice(1).map(([url, init]) => {
      const cabeceras = new Headers(init?.headers);
      return [
        new URL(String(url)).pathname,
        cabeceras.get('authorization'),
        cabeceras.get('idempotency-key'),
        init?.cache,
        init?.body,
      ];
    }),
  ).toEqual(
    Array.from({ length: 2 }, () => [
      '/api/v1/negocios/dulce-portal/caja/cobros',
      'Bearer sesion-ficticia',
      'clave-ficticia',
      'no-store',
      JSON.stringify(solicitud),
    ]),
  );
});
