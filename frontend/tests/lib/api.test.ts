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
