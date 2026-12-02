import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export const ZONA_HORARIA = 'America/Lima';
export const DIAS_MAXIMOS = 366;
const DIA_MS = 86_400_000;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export interface Periodo {
  desde: string;
  hasta: string;
}

const numeroDeDia = (fecha: string) => Date.parse(`${fecha}T00:00:00Z`) / DIA_MS;
const fechaDelDia = (dia: number) => new Date(dia * DIA_MS).toISOString().slice(0, 10);

function esFecha(texto: string): boolean {
  if (!FECHA.test(texto)) return false;
  const dia = numeroDeDia(texto);
  return Number.isFinite(dia) && fechaDelDia(dia) === texto;
}

const formatoLocal = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function enHoraLocal(instante: Date): { fecha: string; hora: string } {
  const partes = Object.fromEntries(
    formatoLocal.formatToParts(instante).map(({ type, value }) => [type, value]),
  );
  return {
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    hora: `${partes.hour}:${partes.minute}`,
  };
}

function rangoNoValido(detalle: string): never {
  throw new ErrorDeDominio('regla-incumplida', 'rango-no-valido', detalle);
}

export function validarPeriodo({ desde, hasta }: Periodo, hoy: string): Periodo {
  if (!esFecha(desde) || !esFecha(hasta)) rangoNoValido('Usa fechas con el formato AAAA-MM-DD.');
  if (desde > hasta) rangoNoValido('La fecha inicial debe ser anterior o igual a la final.');
  if (hasta > hoy) rangoNoValido('El reporte llega hasta hoy.');
  if (largoDe({ desde, hasta }) > DIAS_MAXIMOS)
    rangoNoValido(`Elige un rango de hasta ${DIAS_MAXIMOS} días.`);
  return { desde, hasta };
}

export function largoDe({ desde, hasta }: Periodo): number {
  return numeroDeDia(hasta) - numeroDeDia(desde) + 1;
}

export function diasDe(periodo: Periodo): string[] {
  const inicio = numeroDeDia(periodo.desde);
  return Array.from({ length: largoDe(periodo) }, (_, i) => fechaDelDia(inicio + i));
}

const esFinDeMes = (fecha: string) => fechaDelDia(numeroDeDia(fecha) + 1).endsWith('-01');

function moverMeses(fecha: string, meses: number, alFinal: boolean): string {
  const [anio = 0, mes = 1, dia = 1] = fecha.split('-').map(Number);
  const destino = new Date(Date.UTC(anio, mes - 1 + meses, 1));
  const tope = new Date(
    Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0),
  ).getUTCDate();
  destino.setUTCDate(alFinal ? tope : Math.min(dia, tope));
  return destino.toISOString().slice(0, 10);
}

export function referenciaDe(periodo: Periodo): Periodo {
  if (largoDe(periodo) <= 7)
    return {
      desde: fechaDelDia(numeroDeDia(periodo.desde) - 7),
      hasta: fechaDelDia(numeroDeDia(periodo.hasta) - 7),
    };
  const meses = largoDe(periodo) <= 31 ? 1 : 12;
  return {
    desde: moverMeses(periodo.desde, -meses, false),
    hasta: moverMeses(periodo.hasta, -meses, esFinDeMes(periodo.hasta)),
  };
}
