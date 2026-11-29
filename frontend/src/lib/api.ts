import type { components, operations } from './tipos-api';

type Esquemas = components['schemas'];
type Respuesta<Operacion extends keyof operations> =
  operations[Operacion]['responses'][200]['content']['application/json'];

export type CartaPublica = Esquemas['CartaPublica'];
export type SeccionDeCarta = Esquemas['SeccionDeCarta'];
export type ProductoDeCarta = Esquemas['ProductoDeCarta'];
export type Paleta = Esquemas['Paleta'];
export type TemaResuelto = Esquemas['TemaResuelto'];
export type ColoresDelTema = Esquemas['ColoresDelTema'];
export type PreferenciasDeTema = Esquemas['PreferenciasDeTema'];
export type ResultadoDelTema = Esquemas['ResultadoDelTema'];
export type IdDePaleta = Esquemas['IdDePaleta'];
export type IdDeTipografia = Esquemas['IdDeTipografia'];
export type FormaDeFoto = Esquemas['FormaDeFoto'];
export type EstiloDeFondo = Esquemas['EstiloDeFondo'];

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const PLAZO_MS = 5000;

export class ErrorDeLaApi extends Error {
  constructor(
    readonly estado: number,
    readonly problema?: Esquemas['Problema'],
  ) {
    super(problema?.title ?? `La API respondió ${estado}.`);
  }
}

export function consultarCarta(subdominio: string): Promise<CartaPublica> {
  return solicitar<Respuesta<'consultarCarta'>>(
    `/api/v1/negocios/${encodeURIComponent(subdominio)}/carta`,
  );
}

export async function consultarPaletas(): Promise<Paleta[]> {
  const { paletas } = await solicitar<Respuesta<'consultarPaletas'>>('/api/v1/temas/paletas');
  return paletas;
}

export function previsualizarTema(preferencias: PreferenciasDeTema): Promise<ResultadoDelTema> {
  return solicitar<Respuesta<'previsualizarTema'>>('/api/v1/temas/vista-previa', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(preferencias),
  });
}

async function solicitar<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const respuesta = await fetch(new URL(ruta, API_URL), {
    ...opciones,
    cache: 'no-store',
    signal: AbortSignal.timeout(PLAZO_MS),
  });
  if (!respuesta.ok) {
    throw new ErrorDeLaApi(respuesta.status, await respuesta.json().catch(() => undefined));
  }
  return (await respuesta.json()) as T;
}
