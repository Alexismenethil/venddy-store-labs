import { opcionesDePersonal, rutaDeNegocio, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];
export type TurnoDeCaja = Esquemas['TurnoDeCaja'];
export type CuentaPorCobrar = Esquemas['CuentaPorCobrar'];
export type Cobro = Esquemas['Cobro'];
export type NotaDeVenta = Esquemas['NotaDeVenta'];
export type Arqueo = Esquemas['Arqueo'];
export type SolicitudDeCobro = Esquemas['SolicitudDeCobro'];
export type Movimiento = Esquemas['SolicitudDeMovimientoCaja'];
export type MedioDePago = Esquemas['PagoDeCobro']['medio'];

function caja(subdominio: string) {
  return `${rutaDeNegocio(subdominio)}/caja`;
}

export async function consultarTurno(
  subdominio: string,
  token: string,
): Promise<TurnoDeCaja | null> {
  const resultado = await solicitar<Esquemas['TurnoActual']>(
    `${caja(subdominio)}/turno`,
    opcionesDePersonal('GET', token),
  );
  return resultado.turno;
}

export function abrirTurno(subdominio: string, token: string, fondoCentimos: number) {
  return solicitar<TurnoDeCaja>(
    `${caja(subdominio)}/turno`,
    opcionesDePersonal('POST', token, { fondoCentimos }),
  );
}

export function registrarMovimiento(subdominio: string, token: string, movimiento: Movimiento) {
  return solicitar<Esquemas['MovimientoDeCaja']>(
    `${caja(subdominio)}/turno/movimientos`,
    opcionesDePersonal('POST', token, movimiento),
  );
}

export function cerrarTurno(
  subdominio: string,
  token: string,
  contadoCentimos: number,
  observacion?: string,
) {
  return solicitar<Arqueo>(
    `${caja(subdominio)}/turno/cierre`,
    opcionesDePersonal('POST', token, { contadoCentimos, observacion }),
  );
}

export function consultarCuentas(subdominio: string, token: string) {
  return solicitar<Esquemas['CuentasPorCobrar']>(
    `${caja(subdominio)}/cuentas`,
    opcionesDePersonal('GET', token),
  );
}

export function cobrarCuenta(
  subdominio: string,
  token: string,
  clave: string,
  solicitud: SolicitudDeCobro,
) {
  const opciones = opcionesDePersonal('POST', token, solicitud);
  const headers = new Headers(opciones.headers);
  headers.set('Idempotency-Key', clave);
  return solicitar<NotaDeVenta>(`${caja(subdominio)}/cobros`, { ...opciones, headers }, 10_000);
}

export function listarCobros(subdominio: string, token: string) {
  return solicitar<Esquemas['CobrosDelTurno']>(
    `${caja(subdominio)}/cobros`,
    opcionesDePersonal('GET', token),
  );
}

export function consultarNota(subdominio: string, token: string, id: string) {
  return solicitar<NotaDeVenta>(
    `${caja(subdominio)}/cobros/${encodeURIComponent(id)}`,
    opcionesDePersonal('GET', token),
  );
}

export function anularPedido(subdominio: string, token: string, id: string, motivo: string) {
  return solicitar<Esquemas['PedidoDelComensal']>(
    `${rutaDeNegocio(subdominio)}/pedidos/${encodeURIComponent(id)}/anulacion`,
    opcionesDePersonal('POST', token, { motivo }),
  );
}

export function retirarUnidades(
  subdominio: string,
  token: string,
  id: string,
  indice: number,
  cantidad: number,
  motivo: string,
) {
  return solicitar<Esquemas['PedidoDelComensal']>(
    `${rutaDeNegocio(subdominio)}/pedidos/${encodeURIComponent(id)}/lineas/${indice}/cantidad`,
    opcionesDePersonal('PUT', token, { cantidad, motivo }),
  );
}
