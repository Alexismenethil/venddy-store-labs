import type { ModeloDeLenguaje, SolicitudAlModelo } from '../aplicacion/puertos';

const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

interface RespuestaDeGemini {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

export class ModeloGemini implements ModeloDeLenguaje {
  readonly proveedor = 'gemini';

  constructor(
    private readonly clave: string,
    private readonly modelo: string,
    private readonly pedir: typeof fetch = fetch,
    private readonly plazoMs = 60_000,
  ) {}

  async generar({ instrucciones, esquema, razonamiento = 'medio' }: SolicitudAlModelo) {
    const respuesta = await this.pedir(
      `${URL_BASE}/${encodeURIComponent(this.modelo)}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.clave },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: instrucciones }] }],
          generationConfig: {
            responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: esquema } },
            thinkingConfig: { thinkingLevel: razonamiento === 'bajo' ? 'low' : 'medium' },
          },
        }),
        signal: AbortSignal.timeout(this.plazoMs),
      },
    );
    if (!respuesta.ok) throw new Error(`Gemini respondió ${respuesta.status}.`);
    const cuerpo = (await respuesta.json()) as RespuestaDeGemini;
    const partes = cuerpo.candidates?.[0]?.content?.parts ?? [];
    return JSON.parse(partes.map(({ text }) => text ?? '').join(''));
  }
}
