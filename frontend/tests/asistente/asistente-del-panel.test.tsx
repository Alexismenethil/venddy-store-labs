import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AsistenteDelPanel } from '@/componentes/asistente/asistente-del-panel';
import { consultarLectura, leerVentas, preguntarAlAsistente } from '@/lib/api-de-reportes';

jest.mock('@/lib/api-de-reportes');
jest.mock('@/componentes/personal/sesion-del-personal', () => ({
  useSesionDelPersonal: () => ({ subdominio: 'cafe-alameda', ejecutar }),
  mensajeDelPersonal: (error: Error) => error.message,
}));

const ejecutar = (peticion: (token: string) => unknown) => peticion('token-admin');

test('Asistente flotante del panel', async () => {
  const usuario = userEvent.setup();
  jest.mocked(consultarLectura).mockResolvedValue({
    disponible: true,
    cupo: { usadas: 0, limite: 20, quedan: 20 },
  });
  jest.mocked(leerVentas).mockResolvedValue({
    lectura: {
      titular: 'Vendiste S/ 900.00 esta semana.',
      hallazgos: ['El capuchino lidera.'],
      sugerencia: 'Destácalo en la portada.',
    },
    cupo: { usadas: 1, limite: 20, quedan: 19 },
  });
  jest.mocked(preguntarAlAsistente).mockResolvedValue({
    respuesta: 'Vendes más a las 5 p. m.',
    cupo: { usadas: 2, limite: 20, quedan: 18 },
  });

  render(<AsistenteDelPanel persona="Ana Torres" />);
  await usuario.click(await screen.findByRole('button', { name: 'Abrir el asistente' }));

  const chat = within(screen.getByRole('dialog', { name: 'Tu asistente' }));
  expect(chat.getByText('Te quedan 20 de 20 consultas a la IA hoy')).toBeVisible();
  expect(chat.getByRole('heading', { name: 'Preguntas frecuentes' })).toBeVisible();
  await usuario.click(chat.getByRole('button', { name: /Lee mis ventas de esta semana/ }));
  expect(await chat.findByText('Vendiste S/ 900.00 esta semana.')).toBeVisible();
  expect(leerVentas).toHaveBeenCalledWith(
    'cafe-alameda',
    'token-admin',
    expect.objectContaining({ desde: expect.any(String), hasta: expect.any(String) }),
  );

  await usuario.type(
    chat.getByRole('textbox', { name: 'Pregúntale a tu asistente' }),
    '¿A qué hora vendo más?',
  );
  await usuario.click(chat.getByRole('button', { name: 'Enviar pregunta' }));
  expect(await chat.findByText('Vendes más a las 5 p. m.')).toBeVisible();
  expect(preguntarAlAsistente).toHaveBeenCalledWith(
    'cafe-alameda',
    'token-admin',
    expect.objectContaining({ pregunta: '¿A qué hora vendo más?' }),
  );
  expect(chat.getByText('Te quedan 18 de 20 consultas a la IA hoy')).toBeVisible();
});

test('Pregunta dictada por voz', async () => {
  const usuario = userEvent.setup();
  const dictados: VozFalsa[] = [];
  class VozFalsa {
    lang = '';
    interimResults = false;
    onresult: ((evento: { results: { transcript: string }[][] }) => void) | null = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    start = jest.fn();
    stop = jest.fn();
    constructor() {
      dictados.push(this);
    }
  }
  Object.assign(window, { webkitSpeechRecognition: VozFalsa });
  jest.mocked(consultarLectura).mockResolvedValue({
    disponible: true,
    cupo: { usadas: 0, limite: 20, quedan: 20 },
  });
  jest.mocked(preguntarAlAsistente).mockResolvedValue({
    respuesta: 'El capuchino, con 96 unidades.',
    cupo: { usadas: 1, limite: 20, quedan: 19 },
  });

  render(<AsistenteDelPanel persona="Ana" />);
  await usuario.click(await screen.findByRole('button', { name: 'Abrir el asistente' }));
  await usuario.click(screen.getByRole('button', { name: 'Preguntar por voz' }));
  const [dictado] = dictados;
  expect(dictado?.lang).toBe('es-PE');
  expect(screen.getByRole('button', { name: 'Dejar de escuchar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  act(() => {
    dictado?.onresult?.({ results: [[{ transcript: '¿Qué vendí más?' }]] });
    dictado?.onend?.();
  });

  expect(await screen.findByText('El capuchino, con 96 unidades.')).toBeVisible();
  expect(preguntarAlAsistente).toHaveBeenCalledWith(
    'cafe-alameda',
    'token-admin',
    expect.objectContaining({ pregunta: '¿Qué vendí más?' }),
  );
  Reflect.deleteProperty(window, 'webkitSpeechRecognition');
});
