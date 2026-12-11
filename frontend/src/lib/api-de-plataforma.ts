import { opcionesDePersonal, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];
export type AccesoDePlataforma = Esquemas['AccesoDePlataforma'];
export type SesionDeOperador = Esquemas['SesionDeOperador'];
export type NegocioDePlataforma = Esquemas['NegocioDePlataforma'];
export type NegociosDeLaPlataforma = Esquemas['NegociosDeLaPlataforma'];
export type AltaDeNegocio = Esquemas['AltaDeNegocio'];
export type CambioDeNegocio = Esquemas['CambioDeNegocio'];
export type NegocioCreado = Esquemas['NegocioCreado'];

const BASE = '/api/v1/plataforma';

export function consultarAccesoDePlataforma(): Promise<AccesoDePlataforma> {
  return solicitar(`${BASE}/acceso`);
}

export function ingresarOperador(
  credencial: string,
): Promise<Esquemas['SesionDeOperadorIniciada']> {
  return solicitar(`${BASE}/sesion`, opcionesDePersonal('POST', undefined, { credencial }));
}

export function consultarSesionDeOperador(token: string): Promise<SesionDeOperador> {
  return solicitar(`${BASE}/sesion`, opcionesDePersonal('GET', token));
}

export function cerrarSesionDeOperador(token: string): Promise<void> {
  return solicitar(`${BASE}/sesion`, opcionesDePersonal('DELETE', token));
}

export function listarNegocios(token: string): Promise<NegociosDeLaPlataforma> {
  return solicitar(`${BASE}/negocios`, opcionesDePersonal('GET', token));
}

export function crearNegocio(token: string, alta: AltaDeNegocio): Promise<NegocioCreado> {
  return solicitar(`${BASE}/negocios`, opcionesDePersonal('POST', token, alta));
}

export function cambiarNegocio(
  token: string,
  id: string,
  cambio: CambioDeNegocio,
): Promise<NegocioDePlataforma> {
  return solicitar(
    `${BASE}/negocios/${encodeURIComponent(id)}`,
    opcionesDePersonal('PATCH', token, cambio),
  );
}
