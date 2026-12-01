import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export interface AjusteDeExistencia {
  tipo: 'conteo' | 'entrada' | 'merma';
  cantidad: number;
  nota?: string;
}

export function deltaDelAjuste(actual: number, { tipo, cantidad }: AjusteDeExistencia): number {
  if (tipo === 'conteo') return cantidad - actual;
  if (tipo === 'merma' && cantidad > actual)
    throw new ErrorDeDominio(
      'regla-incumplida',
      'stock-insuficiente',
      `Solo quedan ${actual} unidades.`,
    );
  if (tipo === 'entrada' && actual + cantidad > 2_147_483_647)
    throw new ErrorDeDominio(
      'regla-incumplida',
      'cantidad-no-valida',
      'La entrada supera la cantidad admitida.',
    );
  return tipo === 'merma' ? -cantidad : cantidad;
}

export function huellaDelAjuste(
  id: string,
  { tipo, cantidad, nota = '' }: AjusteDeExistencia,
  resumir: (valor: string) => string,
): string {
  return resumir(JSON.stringify([id, tipo, cantidad, nota]));
}
