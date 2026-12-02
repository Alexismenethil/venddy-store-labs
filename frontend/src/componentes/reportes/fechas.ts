import type { PeriodoDelReporte } from '@/lib/api-de-reportes';

export type Escala = 'dia' | 'semana' | 'mes' | 'anio';
export type Eleccion = Escala | 'rango';

export const ESCALAS: { id: Escala; nombre: string; unidad: string }[] = [
  { id: 'dia', nombre: 'Diario', unidad: 'día' },
  { id: 'semana', nombre: 'Semanal', unidad: 'semana' },
  { id: 'mes', nombre: 'Mensual', unidad: 'mes' },
  { id: 'anio', nombre: 'Anual', unidad: 'año' },
];

export const DIAS_MAXIMOS = 366;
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

const primero = (a: string, b: string) => (a < b ? a : b);
const lunesDe = (fecha: string) =>
  moverDias(fecha, -((new Date(`${fecha}T12:00:00Z`).getUTCDay() + 6) % 7));
const finDeMes = (fecha: string) => {
  const [anio = 0, mes = 1] = fecha.split('-').map(Number);
  return new Date(Date.UTC(anio, mes, 0)).toISOString().slice(0, 10);
};

export function periodoDe(escala: Escala, ancla: string, hoy = fechaDeHoy()): PeriodoDelReporte {
  switch (escala) {
    case 'dia':
      return { desde: ancla, hasta: ancla };
    case 'semana':
      return { desde: lunesDe(ancla), hasta: primero(moverDias(lunesDe(ancla), 6), hoy) };
    case 'mes':
      return { desde: `${ancla.slice(0, 7)}-01`, hasta: primero(finDeMes(ancla), hoy) };
    case 'anio':
      return {
        desde: `${ancla.slice(0, 4)}-01-01`,
        hasta: primero(`${ancla.slice(0, 4)}-12-31`, hoy),
      };
  }
}

export function desplazar(escala: Escala, ancla: string, pasos: number): string {
  const [anio = 0, mes = 1] = ancla.split('-').map(Number);
  switch (escala) {
    case 'dia':
      return moverDias(ancla, pasos);
    case 'semana':
      return moverDias(lunesDe(ancla), 7 * pasos);
    case 'mes':
      return new Date(Date.UTC(anio, mes - 1 + pasos, 1)).toISOString().slice(0, 10);
    case 'anio':
      return `${anio + pasos}-01-01`;
  }
}

export const puedeAvanzar = (escala: Escala, ancla: string, hoy = fechaDeHoy()) =>
  periodoDe(escala, desplazar(escala, ancla, 1), hoy).desde <= hoy;

const nombreDelMes = new Intl.DateTimeFormat('es-PE', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const mesCorto = new Intl.DateTimeFormat('es-PE', { month: 'short', timeZone: 'UTC' });

export const mesDe = (fecha: string) =>
  conMayuscula(nombreDelMes.format(aFecha(fecha)).replace(' de ', ' '));
export const inicialDelMes = (fecha: string) => sinPuntos(mesCorto.format(aFecha(fecha)));

export function tituloDe(escala: Eleccion, ancla: string, periodo: PeriodoDelReporte): string {
  switch (escala) {
    case 'dia':
      return nombreDelDia(ancla);
    case 'semana': {
      const lunes = lunesDe(ancla);
      return sinPuntos(
        `Semana del ${fechaCorta.format(aFecha(lunes))} al ${fechaCorta.format(aFecha(moverDias(lunes, 6)))}`,
      );
    }
    case 'mes':
      return mesDe(ancla);
    case 'anio':
      return ancla.slice(0, 4);
    case 'rango':
      return nombreDelPeriodo(periodo);
  }
}

export function revisarRango(periodo: PeriodoDelReporte, hoy = fechaDeHoy()): string | null {
  if (!periodo.desde || !periodo.hasta) return 'Elige las dos fechas.';
  if (periodo.desde > periodo.hasta) return 'La fecha inicial va antes de la final.';
  if (periodo.hasta > hoy) return 'El reporte llega hasta hoy.';
  if (diasDe(periodo) > DIAS_MAXIMOS) return 'Elige un rango de hasta un año.';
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
