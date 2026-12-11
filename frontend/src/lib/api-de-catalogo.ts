import { opcionesDePersonal, rutaDeNegocio, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];
export type CatalogoAdministrado = Esquemas['CatalogoAdministrado'];
export type SeccionAdministrada = CatalogoAdministrado['secciones'][number];
export type ProductoEditable = Esquemas['ProductoEditable'];
export type ProductoAdministrado = Esquemas['ProductoAdministrado'];
export type SaborDelCatalogo = Esquemas['Sabor'];
export type ToppingDelCatalogo = Esquemas['Topping'];
export type PreferenciasGuardadas = Esquemas['PreferenciasGuardadas'];
export type DestinoDeFoto =
  | `productos/${string}/foto`
  | `sabores/${string}/foto`
  | 'tema/foto-de-fondo';

function catalogo<T>(
  subdominio: string,
  token: string,
  ruta: string,
  metodo = 'GET',
  datos?: object,
) {
  return solicitar<T>(
    `${rutaDeNegocio(subdominio)}/catalogo${ruta ? `/${ruta}` : ''}`,
    opcionesDePersonal(metodo, token, datos),
  );
}

export function consultarCatalogo(subdominio: string, token: string) {
  return catalogo<CatalogoAdministrado>(subdominio, token, '');
}

export function crearSeccion(subdominio: string, token: string, nombre: string) {
  return catalogo<Esquemas['SeccionAdministrada']>(subdominio, token, 'secciones', 'POST', {
    nombre,
  });
}

export function cambiarSeccion(
  subdominio: string,
  token: string,
  id: string,
  datos: Esquemas['CambioDeSeccion'],
) {
  return catalogo<Esquemas['SeccionAdministrada']>(
    subdominio,
    token,
    `secciones/${encodeURIComponent(id)}`,
    'PATCH',
    datos,
  );
}

export function eliminarSeccion(subdominio: string, token: string, id: string) {
  return catalogo<void>(subdominio, token, `secciones/${encodeURIComponent(id)}`, 'DELETE');
}

export function ordenarCatalogo(
  subdominio: string,
  token: string,
  ids: string[],
  seccionId?: string,
) {
  const ruta = seccionId
    ? `secciones/${encodeURIComponent(seccionId)}/productos/orden`
    : 'secciones/orden';
  return catalogo<Esquemas['Orden']>(subdominio, token, ruta, 'PUT', { ids });
}

export function crearProducto(subdominio: string, token: string, datos: ProductoEditable) {
  return catalogo<ProductoAdministrado>(subdominio, token, 'productos', 'POST', datos);
}

export function editarProducto(
  subdominio: string,
  token: string,
  id: string,
  datos: Esquemas['EdicionDeProducto'],
) {
  return catalogo<ProductoAdministrado>(
    subdominio,
    token,
    `productos/${encodeURIComponent(id)}`,
    'PUT',
    datos,
  );
}

export function cambiarProducto(
  subdominio: string,
  token: string,
  id: string,
  datos: Esquemas['CambioDeProducto'],
) {
  return catalogo<ProductoAdministrado>(
    subdominio,
    token,
    `productos/${encodeURIComponent(id)}`,
    'PATCH',
    datos,
  );
}

export function eliminarProducto(subdominio: string, token: string, id: string) {
  return catalogo<void>(subdominio, token, `productos/${encodeURIComponent(id)}`, 'DELETE');
}

export function guardarOpcion(
  subdominio: string,
  token: string,
  tipo: 'sabores' | 'toppings',
  datos: Esquemas['CambioDeTopping'],
  id?: string,
) {
  return catalogo<SaborDelCatalogo | ToppingDelCatalogo>(
    subdominio,
    token,
    id ? `${tipo}/${encodeURIComponent(id)}` : tipo,
    id ? 'PATCH' : 'POST',
    datos,
  );
}

export function eliminarOpcion(
  subdominio: string,
  token: string,
  tipo: 'sabores' | 'toppings',
  id: string,
) {
  return catalogo<void>(subdominio, token, `${tipo}/${encodeURIComponent(id)}`, 'DELETE');
}

export function guardarTema(
  subdominio: string,
  token: string,
  datos: Esquemas['PreferenciasEditables'],
) {
  return catalogo<PreferenciasGuardadas>(subdominio, token, 'tema', 'PUT', datos);
}

export function guardarPlatoDePortada(
  subdominio: string,
  token: string,
  productoId: string | null,
) {
  return catalogo<PreferenciasGuardadas>(subdominio, token, 'tema/portada', 'PUT', { productoId });
}

export function subirFoto(
  subdominio: string,
  token: string,
  destino: DestinoDeFoto,
  archivo: Blob,
) {
  return solicitar<Esquemas['FotoGuardada']>(
    `${rutaDeNegocio(subdominio)}/catalogo/${destino}`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': archivo.type },
      body: archivo,
    },
    20_000,
  );
}

export function retirarFoto(subdominio: string, token: string, destino: DestinoDeFoto) {
  return catalogo<void>(subdominio, token, destino, 'DELETE');
}
