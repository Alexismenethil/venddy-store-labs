import { opcionesDePersonal, rutaDeNegocio, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];

export type EstacionesDelNegocio = Esquemas['EstacionesDelNegocio'];
export type Estacion = Esquemas['Estacion'];
export type CambioDeEstacion = Esquemas['CambioDeEstacion'];
export type TableroDeCocina = Esquemas['TableroDeCocina'];
export type ComandaDeCocina = Esquemas['ComandaDeCocina'];

export function listarEstaciones(subdominio: string, token: string): Promise<EstacionesDelNegocio> {
  return solicitar(`${rutaDeNegocio(subdominio)}/estaciones`, opcionesDePersonal('GET', token));
}

export function crearEstacion(
  subdominio: string,
  token: string,
  nombre: string,
): Promise<Estacion> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/estaciones`,
    opcionesDePersonal('POST', token, { nombre }),
  );
}

export function cambiarEstacion(
  subdominio: string,
  token: string,
  id: string,
  cambio: CambioDeEstacion,
): Promise<EstacionesDelNegocio> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/estaciones/${encodeURIComponent(id)}`,
    opcionesDePersonal('PATCH', token, cambio),
  );
}

export function consultarTablero(subdominio: string, token: string): Promise<TableroDeCocina> {
  return solicitar(`${rutaDeNegocio(subdominio)}/cocina`, opcionesDePersonal('GET', token));
}

export function marcarComandasVistas(
  subdominio: string,
  token: string,
  comandaIds: string[],
): Promise<void> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/cocina/vistas`,
    opcionesDePersonal('POST', token, { comandaIds }),
  );
}

export function cambiarComanda(
  subdominio: string,
  token: string,
  id: string,
  estado: ComandaDeCocina['estado'],
): Promise<Esquemas['ComandaCambiada']> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/cocina/comandas/${encodeURIComponent(id)}/estado`,
    opcionesDePersonal('PUT', token, { estado }),
  );
}

export function entregarPedido(
  subdominio: string,
  token: string,
  id: string,
): Promise<Esquemas['PedidoEntregado']> {
  return solicitar(
    `${rutaDeNegocio(subdominio)}/cocina/pedidos/${encodeURIComponent(id)}/entrega`,
    opcionesDePersonal('POST', token),
  );
}
