import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export const ZONA_HORARIA = 'America/Lima';
export const DIAS_MAXIMOS = 92;
const DIA_MS = 86_400_000;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export interface Periodo {
  desde: string;
  hasta: string;
}

const numeroDeDia = (fecha: string) => Date.parse(`${fecha}T00:00:00Z`) / DIA_MS;
const fechaDelDia = (dia: number) => new Date(dia * DIA_MS).toISOString().slice(0, 10);
const esFecha = (texto: string) => FECHA.test(texto) && fechaDelDia(numeroDeDia(texto)) === texto;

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

export function referenciaDe(periodo: Periodo): Periodo {
  const largo = largoDe(periodo);
  const salto = largo === 1 ? 7 : largo;
  return {
    desde: fechaDelDia(numeroDeDia(periodo.desde) - salto),
    hasta: fechaDelDia(numeroDeDia(periodo.hasta) - salto),
  };
}
