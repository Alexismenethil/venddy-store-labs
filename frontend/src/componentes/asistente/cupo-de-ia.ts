import type { components } from '@/lib/tipos-api';

export type CupoDeIa = components['schemas']['CupoDeIa'];

export function textoDelCupo({ quedan, limite }: CupoDeIa) {
  if (quedan === 0) return `Usaste las ${limite} consultas a la IA de hoy`;
  return `Te ${quedan === 1 ? 'queda' : 'quedan'} ${quedan} de ${limite} consultas a la IA hoy`;
}
