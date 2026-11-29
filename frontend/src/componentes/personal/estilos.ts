import type { RolDePersonal } from '@/lib/api';

export const roles: Record<RolDePersonal, string> = {
  administrador: 'Administración',
  caja: 'Caja',
  preparacion: 'Preparación',
};

export const botonMarca =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-marca px-5 py-2.5 text-apoyo font-semibold text-sobre-marca transition-opacity disabled:opacity-55';
export const botonSimple =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-linea bg-superficie px-4 py-2.5 text-apoyo font-semibold text-tinta transition-colors hover:bg-fondo disabled:opacity-55';
export const campo =
  'min-h-11 w-full rounded-2xl border border-linea bg-fondo px-4 py-2.5 text-lectura text-tinta';
export const panel = 'rounded-[1.75rem] border border-linea bg-superficie shadow-suave';
