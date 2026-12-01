import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export type Proveedor = 'google' | 'local';

export interface Identidad {
  proveedor: Proveedor;
  sujeto: string;
  correo: string;
  nombre: string;
  foto: string | null;
}

const DIA_MS = 86_400_000;
export const PEDIDOS_DE_FRECUENTE = 3;
export const DIAS_DE_FRECUENCIA = 30;

export function venceSesionDeCliente(inicio: Date): Date {
  return new Date(inicio.getTime() + 30 * DIA_MS);
}

export function inicioDeFrecuencia(ahora: Date): Date {
  return new Date(ahora.getTime() - DIAS_DE_FRECUENCIA * DIA_MS);
}

export function esFrecuente(pedidosRecientes: number): boolean {
  return pedidosRecientes >= PEDIDOS_DE_FRECUENTE;
}

export function nombreDeIdentidad(nombre: unknown, correo: string): string {
  const limpio = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ') : '';
  return (limpio || correo.slice(0, correo.indexOf('@'))).slice(0, 80);
}

export function negocioNoEncontrado() {
  return new ErrorDeDominio('no-encontrado', 'negocio-no-encontrado', 'El negocio no existe.');
}

export function credencialNoValida() {
  return new ErrorDeDominio(
    'no-autenticado',
    'credencial-no-valida',
    'No pudimos comprobar tu cuenta. Intenta de nuevo.',
  );
}

export function sesionDeClienteNoValida() {
  return new ErrorDeDominio('no-autenticado', 'sesion-no-valida', 'Vuelve a entrar con tu cuenta.');
}

export function cuentasNoDisponibles() {
  return new ErrorDeDominio(
    'no-disponible',
    'cuentas-no-disponibles',
    'Las cuentas de cliente no están disponibles por ahora.',
  );
}
