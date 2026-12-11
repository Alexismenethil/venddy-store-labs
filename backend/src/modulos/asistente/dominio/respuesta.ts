export const objeto = (valor: unknown): Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};

export const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

export function texto(valor: unknown, maximo: number) {
  if (typeof valor !== 'string') return '';
  return valor.replace(/\s+/g, ' ').trim().slice(0, maximo).trim();
}
