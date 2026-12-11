import { datosDeVentas, type ResumenDeVentas } from './lectura';
import { objeto, texto } from './respuesta';

export const ESQUEMA_DE_RESPUESTA = {
  type: 'object',
  properties: {
    respuesta: { type: 'string', description: 'De una a cuatro oraciones, directas.' },
  },
  required: ['respuesta'],
};

export function instruccionesDePregunta(pregunta: string, reporte: ResumenDeVentas) {
  return [
    'Eres el asistente de Venddy Store dentro del panel de un negocio de comida.',
    'Respondes las preguntas de su dueño en español del Perú, con tono cercano y concreto.',
    'Usa solo las cifras de abajo; no inventes datos. Escribe los montos como S/ 12.50.',
    'Si las cifras no alcanzan para responder, dilo y sugiere dónde mirarlo en el panel.',
    'Responde en una a cuatro oraciones, sin listas ni formato.',
    '',
    ...datosDeVentas(reporte),
    '',
    `Pregunta: ${pregunta.trim()}`,
  ].join('\n');
}

export function normalizarRespuesta(bruta: unknown) {
  const respuesta = texto(objeto(bruta).respuesta, 900);
  if (!respuesta) throw new Error('La respuesta llegó vacía.');
  return respuesta;
}
