export const URL_PRUEBAS_APP =
  process.env.DATABASE_URL_PRUEBAS ??
  'postgresql://venddy_app:venddy_app_local_2026@localhost:5435/venddy_pruebas';

export const URL_PRUEBAS_PROPIETARIO =
  process.env.DATABASE_URL_PRUEBAS_PROPIETARIO ??
  'postgresql://venddy_propietario:venddy_local_2026@localhost:5435/venddy_pruebas';

export const URL_INACCESIBLE = 'postgresql://venddy_app:clave-de-prueba@127.0.0.1:1/venddy_pruebas';

const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]', 'db']);

export function exigirBaseDePruebas(url: string): void {
  const { hostname, pathname } = new URL(url);
  if (!HOSTS_LOCALES.has(hostname) || !pathname.endsWith('_pruebas')) {
    throw new Error(
      'Las pruebas de integración solo usan una base local cuyo nombre termina en _pruebas.',
    );
  }
}

export function exigirMismaBase(aplicacion: string, propietario: string): void {
  const destino = (url: string) => {
    const { hostname, port, pathname } = new URL(url);
    return `${hostname}:${port}${pathname}`;
  };
  if (destino(aplicacion) !== destino(propietario)) {
    throw new Error(
      'Las URLs de pruebas del rol de aplicación y del propietario deben usar la misma base.',
    );
  }
}

export async function esperarHasta(condicion: () => boolean, plazoMs = 3_000): Promise<void> {
  const limite = Date.now() + plazoMs;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('La condición no se cumplió a tiempo.');
    await new Promise((resolver) => setTimeout(resolver, 10));
  }
}
