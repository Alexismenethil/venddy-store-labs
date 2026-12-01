import { opcionesDePersonal, rutaDeNegocio, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];
export type ExistenciaControlada = Esquemas['ExistenciaControlada'];
export type AjusteDeExistencia = Esquemas['AjusteDeExistencia'];
export type MovimientoDeExistencia = Esquemas['MovimientoDeExistencia'];

function base(subdominio: string) {
  return `${rutaDeNegocio(subdominio)}/inventario`;
}

export async function consultarExistencias(subdominio: string, token: string) {
  return (
    await solicitar<Esquemas['ListaDeExistencias']>(
      base(subdominio),
      opcionesDePersonal('GET', token),
    )
  ).existencias;
}

export function activarExistencia(
  subdominio: string,
  token: string,
  datos: Esquemas['ActivacionDeStock'],
) {
  return solicitar<ExistenciaControlada>(
    base(subdominio),
    opcionesDePersonal('POST', token, datos),
  );
}

export function desactivarExistencia(subdominio: string, token: string, id: string) {
  return solicitar<void>(
    `${base(subdominio)}/${encodeURIComponent(id)}`,
    opcionesDePersonal('DELETE', token),
  );
}

export function ajustarExistencia(
  subdominio: string,
  token: string,
  id: string,
  clave: string,
  datos: AjusteDeExistencia,
) {
  const opciones = opcionesDePersonal('POST', token, datos);
  const headers = new Headers(opciones.headers);
  headers.set('Idempotency-Key', clave);
  return solicitar<Esquemas['ResultadoDeAjuste']>(
    `${base(subdominio)}/${encodeURIComponent(id)}/ajustes`,
    { ...opciones, headers },
    10_000,
  );
}

export function consultarMovimientos(
  subdominio: string,
  token: string,
  id: string,
  antes?: string,
) {
  const cursor = antes ? `?${new URLSearchParams({ antes })}` : '';
  return solicitar<Esquemas['HistorialDeExistencia']>(
    `${base(subdominio)}/${encodeURIComponent(id)}/movimientos${cursor}`,
    opcionesDePersonal('GET', token),
  );
}
