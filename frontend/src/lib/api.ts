import type { components, operations } from './tipos-api';

type Esquemas = components['schemas'];
type Respuesta<Operacion extends keyof operations> = operations[Operacion]['responses'] extends {
  200: { content: { 'application/json': infer Cuerpo } };
}
  ? Cuerpo
  : never;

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

export type PersonaParaIngreso = Esquemas['PersonaParaIngreso'];
export type SesionDePersonal = Esquemas['SesionDePersonal'];
export type SesionIniciada = Esquemas['SesionIniciada'];
export type PersonaDelNegocio = Esquemas['PersonaDelNegocio'];
export type RolDePersonal = Esquemas['RolDePersonal'];
export type SolicitudDePersona = Esquemas['SolicitudDePersona'];
export type CambioDePersona = Esquemas['CambioDePersona'];
export type MesaDelNegocio = Esquemas['MesaDelNegocio'];
export type MesaConToken = Esquemas['MesaConToken'];
export type CambioDeMesa = Esquemas['CambioDeMesa'];

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const API_PUBLICA = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const PLAZO_MS = 5000;
const PLAZO_DE_CONFIRMACION_MS = 10_000;

export class ErrorDeLaApi extends Error {
  constructor(
    readonly estado: number,
    readonly problema?: Esquemas['Problema'],
    readonly reintentarEn?: number,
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

function opcionesDePersonal(method: string, token?: string, datos?: object): RequestInit {
  return {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(datos ? { 'content-type': 'application/json' } : {}),
    },
    ...(datos ? { body: JSON.stringify(datos) } : {}),
  };
}

export async function listarAcceso(subdominio: string): Promise<PersonaParaIngreso[]> {
  const { personal } = await solicitar<Esquemas['AccesoDelNegocio']>(
    `${rutaDeNegocio(subdominio)}/acceso`,
  );
  return personal;
}

export function iniciarSesionPersonal(
  subdominio: string,
  personalId: string,
  pin: string,
): Promise<SesionIniciada> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/sesiones`,
    opcionesDePersonal('POST', undefined, { personalId, pin }),
  );
}

export function consultarSesionPersonal(
  subdominio: string,
  token: string,
): Promise<SesionDePersonal> {
  return solicitar(`${rutaDeNegocio(subdominio)}/sesion`, opcionesDePersonal('GET', token));
}

export function cerrarSesionPersonal(subdominio: string, token: string): Promise<void> {
  return solicitar(`${rutaDeNegocio(subdominio)}/sesion`, opcionesDePersonal('DELETE', token));
}

export async function listarPersonal(
  subdominio: string,
  token: string,
): Promise<PersonaDelNegocio[]> {
  const { personal } = await solicitar<Esquemas['PersonalDelNegocio']>(
    `${rutaDeNegocio(subdominio)}/personal`,
    opcionesDePersonal('GET', token),
  );
  return personal;
}

export function crearPersona(
  subdominio: string,
  token: string,
  datos: SolicitudDePersona,
): Promise<PersonaDelNegocio> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/personal`,
    opcionesDePersonal('POST', token, datos),
  );
}

function rutaDePersona(subdominio: string, id: string) {
  return `${rutaDeNegocio(subdominio)}/personal/${encodeURIComponent(id)}`;
}

export function cambiarPersona(
  subdominio: string,
  token: string,
  id: string,
  datos: CambioDePersona,
): Promise<PersonaDelNegocio> {
  return solicitar(rutaDePersona(subdominio, id), opcionesDePersonal('PATCH', token, datos));
}

export function restablecerPin(
  subdominio: string,
  token: string,
  id: string,
  pin: string,
): Promise<void> {
  return solicitar(
    `${rutaDePersona(subdominio, id)}/pin`,
    opcionesDePersonal('PUT', token, { pin }),
  );
}

export function revocarSesiones(subdominio: string, token: string, id: string): Promise<void> {
  return solicitar(
    `${rutaDePersona(subdominio, id)}/sesiones`,
    opcionesDePersonal('DELETE', token),
  );
}

export async function listarMesas(subdominio: string, token: string): Promise<MesaDelNegocio[]> {
  const { mesas } = await solicitar<Esquemas['MesasDelNegocio']>(
    `${rutaDeNegocio(subdominio)}/mesas`,
    opcionesDePersonal('GET', token),
  );
  return mesas;
}

export function crearMesa(
  subdominio: string,
  token: string,
  nombre: string,
): Promise<MesaConToken> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/mesas`,
    opcionesDePersonal('POST', token, { nombre }),
  );
}

export function cambiarMesa(
  subdominio: string,
  token: string,
  id: string,
  datos: CambioDeMesa,
): Promise<MesaDelNegocio> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/mesas/${encodeURIComponent(id)}`,
    opcionesDePersonal('PATCH', token, datos),
  );
}

export function regenerarCodigoMesa(
  subdominio: string,
  token: string,
  id: string,
): Promise<MesaConToken> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/mesas/${encodeURIComponent(id)}/token`,
    opcionesDePersonal('POST', token),
  );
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
    const reintentar = Number(respuesta.headers.get('retry-after'));
    throw new ErrorDeLaApi(
      respuesta.status,
      await respuesta.json().catch(() => undefined),
      reintentar > 0 ? reintentar : undefined,
    );
  }
  return (respuesta.status === 204 ? undefined : await respuesta.json()) as T;
}
