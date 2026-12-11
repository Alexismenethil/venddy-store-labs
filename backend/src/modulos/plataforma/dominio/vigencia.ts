import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export type VigenciaDePago = 'vencido' | 'por-vencer' | 'al-dia';

const DIA_MS = 86_400_000;
const formatoLocal = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const hoyEnLima = (ahora: Date) => formatoLocal.format(ahora);

const instanteDe = (fecha: string) => new Date(`${fecha}T00:00:00Z`);
const fechaDe = (instante: Date) => instante.toISOString().slice(0, 10);

export function vigenciaDe(pagadoHasta: string, hoy: string): VigenciaDePago {
  if (pagadoHasta < hoy) return 'vencido';
  const dias = (instanteDe(pagadoHasta).getTime() - instanteDe(hoy).getTime()) / DIA_MS;
  return dias <= 7 ? 'por-vencer' : 'al-dia';
}

export function sumarMeses(fecha: string, meses: number): string {
  const destino = instanteDe(fecha);
  const dia = destino.getUTCDate();
  destino.setUTCDate(1);
  destino.setUTCMonth(destino.getUTCMonth() + meses + 1, 0);
  destino.setUTCDate(Math.min(dia, destino.getUTCDate()));
  return fechaDe(destino);
}

export function validarPagadoHasta(fecha: string, diaDelAlta: string, hoy: string): void {
  const instante = instanteDe(fecha);
  if (
    !Number.isFinite(instante.getTime()) ||
    fechaDe(instante) !== fecha ||
    fecha < diaDelAlta ||
    fecha > sumarMeses(hoy, 12)
  ) {
    throw new ErrorDeDominio(
      'regla-incumplida',
      'vigencia-no-valida',
      'El pago debe quedar entre el día del alta y un año después de hoy.',
    );
  }
}
