const FORMATO = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const RESERVADOS = new Set(['www', 'api', 'admin', 'app']);

export function esSubdominioDeNegocio(subdominio: string): boolean {
  return FORMATO.test(subdominio) && !RESERVADOS.has(subdominio);
}

export function extraerSubdominio(host: string, dominioRaiz: string): string | undefined {
  const nombre = host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  const sufijo = `.${dominioRaiz.toLowerCase().replace(/\.$/, '')}`;
  if (!nombre.endsWith(sufijo)) return undefined;

  const subdominio = nombre.slice(0, -sufijo.length);
  return esSubdominioDeNegocio(subdominio) ? subdominio : undefined;
}
