const FORMATO = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const RESERVADOS = new Set(['www', 'api', 'admin', 'app']);

export const negociosPorRuta = () => process.env.NEXT_PUBLIC_NEGOCIOS_POR_RUTA === '1';

export function rutaDeCartaDelNegocio(subdominio: string): string {
  return negociosPorRuta() ? `/carta/${encodeURIComponent(subdominio)}` : '/';
}

export function esSubdominioDeNegocio(subdominio: string): boolean {
  return FORMATO.test(subdominio) && !RESERVADOS.has(subdominio);
}

export function sugerirSubdominio(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 63)
    .replace(/-+$/, '');
}

const nombreDelHost = (host: string) => host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');

export const esDominioRaiz = (host: string, dominioRaiz: string) =>
  nombreDelHost(host) === nombreDelHost(dominioRaiz);

export function extraerSubdominio(host: string, dominioRaiz: string): string | undefined {
  const nombre = nombreDelHost(host);
  const sufijo = `.${nombreDelHost(dominioRaiz)}`;
  if (!nombre.endsWith(sufijo)) return undefined;

  const subdominio = nombre.slice(0, -sufijo.length);
  return esSubdominioDeNegocio(subdominio) ? subdominio : undefined;
}
