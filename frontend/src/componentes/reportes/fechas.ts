import type { PeriodoDelReporte } from '@/lib/api-de-reportes';

export type Atajo = 'hoy' | 'ayer' | 'semana' | 'treinta' | 'mes';

export const ATAJOS: { id: Atajo; nombre: string }[] = [
  { id: 'hoy', nombre: 'Hoy' },
  { id: 'ayer', nombre: 'Ayer' },
  { id: 'semana', nombre: '7 días' },
  { id: 'treinta', nombre: '30 días' },
  { id: 'mes', nombre: 'Este mes' },
];

export const DIAS_MAXIMOS = 92;
const DIA_MS = 86_400_000;
const hoyEnLima = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const fechaDeHoy = (ahora = new Date()) => hoyEnLima.format(ahora);

export function moverDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

export function diasDe({ desde, hasta }: PeriodoDelReporte): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / DIA_MS) + 1;
}

export function periodoDelAtajo(atajo: Atajo, hoy = fechaDeHoy()): PeriodoDelReporte {
  switch (atajo) {
    case 'hoy':
      return { desde: hoy, hasta: hoy };
    case 'ayer':
      return { desde: moverDias(hoy, -1), hasta: moverDias(hoy, -1) };
    case 'semana':
      return { desde: moverDias(hoy, -6), hasta: hoy };
    case 'treinta':
      return { desde: moverDias(hoy, -29), hasta: hoy };
    case 'mes':
      return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
  }
}

export function revisarRango(periodo: PeriodoDelReporte, hoy = fechaDeHoy()): string | null {
  if (!periodo.desde || !periodo.hasta) return 'Elige las dos fechas.';
  if (periodo.desde > periodo.hasta) return 'La fecha inicial va antes de la final.';
  if (periodo.hasta > hoy) return 'El reporte llega hasta hoy.';
  if (diasDe(periodo) > DIAS_MAXIMOS) return `Elige ${DIAS_MAXIMOS} días o menos.`;
  return null;
}

const aFecha = (texto: string) => new Date(`${texto}T12:00:00Z`);
const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
const sinPuntos = (texto: string) => texto.replaceAll('.', '');
const fechaLarga = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const fechaCorta = new Intl.DateTimeFormat('es-PE', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const diaCorto = new Intl.DateTimeFormat('es-PE', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const diaDeLaSemana = new Intl.DateTimeFormat('es-PE', { weekday: 'short', timeZone: 'UTC' });

export const nombreDelDia = (fecha: string) => conMayuscula(fechaLarga.format(aFecha(fecha)));
export const diaAbreviado = (fecha: string) => sinPuntos(diaCorto.format(aFecha(fecha)));
export const inicialDelDia = (fecha: string) => sinPuntos(diaDeLaSemana.format(aFecha(fecha)));

export function nombreDelPeriodo({ desde, hasta }: PeriodoDelReporte): string {
  if (desde === hasta) return nombreDelDia(desde);
  return sinPuntos(`${fechaCorta.format(aFecha(desde))} – ${fechaCorta.format(aFecha(hasta))}`);
}

export function nombreCorto({ desde, hasta }: PeriodoDelReporte): string {
  if (desde === hasta) return diaAbreviado(desde);
  return sinPuntos(`${fechaCorta.format(aFecha(desde))} – ${fechaCorta.format(aFecha(hasta))}`);
}
