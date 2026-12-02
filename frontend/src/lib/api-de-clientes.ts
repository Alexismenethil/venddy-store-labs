import { opcionesDePersonal, rutaDeNegocio, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];
export type AccesoDeClientes = Esquemas['AccesoDeClientes'];
export type ClienteDeLaCuenta = Esquemas['ClienteDeLaCuenta'];
export type SesionDeClienteIniciada = Esquemas['SesionDeClienteIniciada'];
export type PedidoDelCliente = Esquemas['PedidosDelCliente']['pedidos'][number];
export type ClientesDelNegocio = Esquemas['ClientesDelNegocio'];
export type ClienteDelNegocio = ClientesDelNegocio['clientes'][number];

const ruta = (subdominio: string, resto = '') => `${rutaDeNegocio(subdominio)}/clientes${resto}`;

export function consultarAccesoDeClientes(subdominio: string): Promise<AccesoDeClientes> {
  return solicitar(ruta(subdominio, '/acceso'));
}

export function ingresarCliente(
  subdominio: string,
  credencial: string,
): Promise<SesionDeClienteIniciada> {
  return solicitar(
    ruta(subdominio, '/sesion'),
    opcionesDePersonal('POST', undefined, { credencial }),
  );
}

export function consultarSesionDeCliente(
  subdominio: string,
  token: string,
): Promise<Esquemas['SesionDeCliente']> {
  return solicitar(ruta(subdominio, '/sesion'), opcionesDePersonal('GET', token));
}

export function cerrarSesionDeCliente(subdominio: string, token: string): Promise<void> {
  return solicitar(ruta(subdominio, '/sesion'), opcionesDePersonal('DELETE', token));
}

export async function consultarMisPedidos(
  subdominio: string,
  token: string,
): Promise<PedidoDelCliente[]> {
  const { pedidos } = await solicitar<Esquemas['PedidosDelCliente']>(
    ruta(subdominio, '/sesion/pedidos'),
    opcionesDePersonal('GET', token),
  );
  return pedidos;
}

export function listarClientes(
  subdominio: string,
  token: string,
  {
    buscar = '',
    pagina = 1,
    tamano = 20,
  }: { buscar?: string; pagina?: number; tamano?: number } = {},
): Promise<ClientesDelNegocio> {
  const consulta = new URLSearchParams({ pagina: String(pagina), tamano: String(tamano) });
  if (buscar.trim()) consulta.set('buscar', buscar.trim());
  return solicitar(ruta(subdominio, `?${consulta}`), opcionesDePersonal('GET', token));
}

export function credencialDePrueba(correo: string, nombre: string): string {
  const utf8 = encodeURIComponent(JSON.stringify({ correo, nombre })).replace(
    /%([0-9A-F]{2})/g,
    (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)),
  );
  const base64 = btoa(utf8);
  return `local.${base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
