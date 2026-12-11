import { ModeloGemini } from '../../../src/modulos/asistente/infraestructura/gemini';
import { ModeloDeDemostracion } from '../../../src/modulos/asistente/infraestructura/modelo-de-demostracion';
import { AvisosPorCorreo } from '../../../src/modulos/plataforma/infraestructura/avisos-por-correo.resend';

const responder = (estado: number, cuerpo: unknown) =>
  jest.fn(async () => new Response(JSON.stringify(cuerpo), { status: estado }));

test('Gemini con salida estructurada', async () => {
  const pedir = responder(200, {
    candidates: [{ content: { parts: [{ text: '{"titular":' }, { text: '"Hola"}' }] } }],
  });
  const modelo = new ModeloGemini('clave-de-prueba', 'gemini-3.8-flash', pedir);

  const esquema = { type: 'object', properties: { titular: { type: 'string' } } };
  expect(await modelo.generar({ instrucciones: 'Resume', esquema })).toEqual({ titular: 'Hola' });

  const [url, opciones] = pedir.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
  );
  expect(opciones.headers).toMatchObject({ 'x-goog-api-key': 'clave-de-prueba' });
  expect(JSON.parse(String(opciones.body))).toEqual({
    contents: [{ role: 'user', parts: [{ text: 'Resume' }] }],
    generationConfig: {
      responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: esquema } },
      thinkingConfig: { thinkingLevel: 'medium' },
    },
  });
});

test('Gemini con error', async () => {
  const modelo = new ModeloGemini('clave-de-prueba', 'gemini-3.8-flash', responder(429, {}));
  await expect(modelo.generar({ instrucciones: 'x', esquema: {} })).rejects.toThrow('429');
});

test('Modelo de demostración', async () => {
  const modelo = new ModeloDeDemostracion();
  const lectura = await modelo.generar({
    instrucciones: '',
    esquema: { properties: { hallazgos: {} } },
  });
  const propuesta = await modelo.generar({ instrucciones: '', esquema: { properties: {} } });
  expect(lectura).toHaveProperty('hallazgos');
  expect(propuesta).toHaveProperty('subdominio', 'cafe-aurora');
});

test('Aviso por correo de un alta propia', async () => {
  const pedir = responder(200, { id: 'correo-1' });
  const avisos = new AvisosPorCorreo(
    {
      clave: 'clave-de-resend',
      remitente: 'Venddy <onboarding@resend.dev>',
      destinatarios: ['lucia@venddy.test'],
      origenWeb: 'https://venddy.store',
    },
    pedir,
  );

  await avisos.avisar({
    nombre: 'Café Aurora',
    subdominio: 'cafe-aurora',
    correo: 'sofia@venddy.test',
  });

  const [url, opciones] = pedir.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe('https://api.resend.com/emails');
  expect(opciones.headers).toMatchObject({ authorization: 'Bearer clave-de-resend' });
  const cuerpo = JSON.parse(String(opciones.body));
  expect(cuerpo).toMatchObject({
    from: 'Venddy <onboarding@resend.dev>',
    to: ['lucia@venddy.test'],
    subject: 'Nuevo negocio en Venddy: Café Aurora',
  });
  expect(cuerpo.text).toContain('https://cafe-aurora.venddy.store');

  const sinDestino = new AvisosPorCorreo(
    { ...{ clave: 'x', remitente: 'y', origenWeb: 'https://venddy.store' }, destinatarios: [] },
    pedir,
  );
  await sinDestino.avisar({ nombre: 'A', subdominio: 'a', correo: 'a@b.pe' });
  expect(pedir).toHaveBeenCalledTimes(1);

  const fallida = new AvisosPorCorreo(
    { clave: 'x', remitente: 'y', destinatarios: ['l@v.pe'], origenWeb: 'https://venddy.store' },
    responder(403, {}),
  );
  await expect(fallida.avisar({ nombre: 'A', subdominio: 'a', correo: 'a@b.pe' })).rejects.toThrow(
    '403',
  );
});
