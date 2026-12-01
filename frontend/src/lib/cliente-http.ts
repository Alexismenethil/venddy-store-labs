import type { components } from './tipos-api';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
export const API_PUBLICA = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const PLAZO_MS = 5000;

export class ErrorDeLaApi extends Error {
  constructor(
    readonly estado: number,
    readonly problema?: components['schemas']['Problema'],
    readonly reintentarEn?: number,
  ) {
    super(problema?.title ?? `La API respondió ${estado}.`);
  }
}

export function rutaDeNegocio(subdominio: string): string {
  return `/api/v1/negocios/${encodeURIComponent(subdominio)}`;
}

export function opcionesDePersonal(method: string, token?: string, datos?: object): RequestInit {
  return {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(datos ? { 'content-type': 'application/json' } : {}),
    },
    ...(datos ? { body: JSON.stringify(datos) } : {}),
  };
}

async function pedir(ruta: string, opciones: RequestInit, plazoMs: number) {
  const respuesta = await fetch(
    new URL(ruta, typeof window === 'undefined' ? API_URL : API_PUBLICA),
    {
      ...opciones,
      cache: 'no-store',
      signal: AbortSignal.timeout(plazoMs),
    },
  );
  if (!respuesta.ok) {
    const reintentar = Number(respuesta.headers.get('retry-after'));
    throw new ErrorDeLaApi(
      respuesta.status,
      await respuesta.json().catch(() => undefined),
      reintentar > 0 ? reintentar : undefined,
    );
  }
  return respuesta;
}

export async function solicitar<T>(
  ruta: string,
  opciones: RequestInit = {},
  plazoMs = PLAZO_MS,
): Promise<T> {
  const respuesta = await pedir(ruta, opciones, plazoMs);
  return (respuesta.status === 204 ? undefined : await respuesta.json()) as T;
}

export async function solicitarArchivo(
  ruta: string,
  opciones: RequestInit = {},
  plazoMs = PLAZO_MS,
): Promise<Blob> {
  return (await pedir(ruta, opciones, plazoMs)).blob();
}
