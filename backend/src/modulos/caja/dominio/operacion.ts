import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export const mediosDePago = ['efectivo', 'yape', 'plin', 'tarjeta', 'transferencia'] as const;
export type MedioDePago = (typeof mediosDePago)[number];
export type TotalesPorMedio = Record<MedioDePago, number>;

export interface PagoDeCobro {
  medio: MedioDePago;
  montoCentimos: number;
  recibidoCentimos?: number;
}

export interface SaldosDelTurno {
  fondoCentimos: number;
  ingresosCentimos: number;
  retirosCentimos: number;
  totalesPorMedio: TotalesPorMedio;
}

export function validarPagos(total: number, pagos: readonly PagoDeCobro[]) {
  if (
    new Set(pagos.map(({ medio }) => medio)).size !== pagos.length ||
    pagos.reduce((suma, { montoCentimos }) => suma + montoCentimos, 0) !== total ||
    pagos.some(
      ({ medio, montoCentimos, recibidoCentimos }) =>
        !Number.isSafeInteger(montoCentimos) ||
        montoCentimos <= 0 ||
        (medio === 'efectivo'
          ? !Number.isSafeInteger(recibidoCentimos) || (recibidoCentimos ?? 0) < montoCentimos
          : recibidoCentimos !== undefined),
    )
  ) {
    throw new ErrorDeDominio(
      'regla-incumplida',
      'pagos-no-cuadran',
      'Los pagos deben cubrir el total. Revisa los importes y el efectivo recibido.',
    );
  }
  const efectivo = pagos.find(({ medio }) => medio === 'efectivo');
  return efectivo ? (efectivo.recibidoCentimos ?? 0) - efectivo.montoCentimos : 0;
}

export function efectivoEsperado(turno: SaldosDelTurno) {
  return (
    turno.fondoCentimos +
    turno.totalesPorMedio.efectivo +
    turno.ingresosCentimos -
    turno.retirosCentimos
  );
}

export function arqueo(esperadoCentimos: number, contadoCentimos: number, observacion: string) {
  const diferenciaCentimos = contadoCentimos - esperadoCentimos;
  const nota = observacion.trim();
  if (diferenciaCentimos !== 0 && !nota)
    throw new ErrorDeDominio(
      'regla-incumplida',
      'observacion-requerida',
      'Indica el motivo de la diferencia del arqueo.',
    );
  return { esperadoCentimos, contadoCentimos, diferenciaCentimos, observacion: nota };
}

export function numeroDeNota(numero: number) {
  return `NV-${String(numero).padStart(6, '0')}`;
}
