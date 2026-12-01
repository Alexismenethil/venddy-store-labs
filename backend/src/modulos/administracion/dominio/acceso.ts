import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export type Rol = 'administrador' | 'caja' | 'preparacion';
export const tiposDeOperacion = [
  'cambiar-preparacion',
  'cobrar-y-anular',
  'turno-y-arqueo',
  'ajustar-stock',
  'configurar-catalogo-y-personal',
  'consultar-reportes',
  'consultar-clientes',
] as const;
export type Operacion = (typeof tiposDeOperacion)[number];

const permisos: Record<Rol, readonly Operacion[]> = {
  administrador: tiposDeOperacion,
  caja: ['cobrar-y-anular', 'turno-y-arqueo', 'cambiar-preparacion'],
  preparacion: ['cambiar-preparacion'],
};
export const intentosPermitidos = 5;
export const minutosDeBloqueo = 15;

export function puede(rol: Rol, operacion: Operacion): boolean {
  return permisos[rol].includes(operacion);
}

export function esPinSimple(pin: string): boolean {
  return /^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin);
}

export function validarPin(pin: string): void {
  if (!/^\d{6}$/.test(pin)) {
    throw new ErrorDeDominio('regla-incumplida', 'pin-invalido', 'El PIN debe tener seis dígitos.');
  }
  if (esPinSimple(pin)) {
    throw new ErrorDeDominio(
      'regla-incumplida',
      'pin-demasiado-simple',
      'Elige seis dígitos que no sean iguales ni consecutivos.',
    );
  }
}

export function venceSesion(inicio: Date): Date {
  return new Date(inicio.getTime() + 12 * 60 * 60 * 1000);
}
