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

export type SolicitudDePedido = Esquemas['SolicitudDePedido'];
export type LineaSolicitada = Esquemas['LineaSolicitada'];
export type LineaRechazada = Esquemas['LineaRechazada'];
export type PedidoDelComensal = Esquemas['PedidoDelComensal'];
export type ConfirmacionDePedido = Esquemas['ConfirmacionDePedido'];
export type MesaDelComensal = Esquemas['MesaDelComensal'];

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const API_PUBLICA = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const PLAZO_MS = 5000;
const PLAZO_DE_CONFIRMACION_MS = 10_000;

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

function rutaDeNegocio(subdominio: string): string {
  return `/api/v1/negocios/${encodeURIComponent(subdominio)}`;
}

export function verificarMesa(subdominio: string, token: string): Promise<MesaDelComensal> {
  return solicitar(`${rutaDeNegocio(subdominio)}/mesa`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function registrarPedido(
  subdominio: string,
  token: string,
  clave: string,
  cuerpo: SolicitudDePedido,
): Promise<ConfirmacionDePedido> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/pedidos`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': clave,
        'content-type': 'application/json',
      },
      body: JSON.stringify(cuerpo),
    },
    PLAZO_DE_CONFIRMACION_MS,
  );
}

export function consultarPedido(
  subdominio: string,
  id: string,
  seguimiento: string,
): Promise<PedidoDelComensal> {
  return solicitar(`${rutaDeNegocio(subdominio)}/pedidos/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${seguimiento}` },
  });
}

async function solicitar<T>(
  ruta: string,
  opciones: RequestInit = {},
  plazoMs = PLAZO_MS,
): Promise<T> {
  const respuesta = await fetch(
    new URL(ruta, typeof window === 'undefined' ? API_URL : API_PUBLICA),
    {
      ...opciones,
      cache: 'no-store',
      signal: AbortSignal.timeout(plazoMs),
    },
  );
  if (!respuesta.ok) {
    throw new ErrorDeLaApi(respuesta.status, await respuesta.json().catch(() => undefined));
  }
  return (await respuesta.json()) as T;
}
