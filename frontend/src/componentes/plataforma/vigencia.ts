import { diasDe, fechaDeHoy } from '@/componentes/reportes/fechas';
import type { NegocioDePlataforma } from '@/lib/api-de-plataforma';

export { fechaDeHoy };

const fechaCorta = new Intl.DateTimeFormat('es-PE', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export function textoDeVigencia(negocio: NegocioDePlataforma, hoy: string): string {
  const dias = diasDe({ desde: hoy, hasta: negocio.pagadoHasta }) - 1;
  if (dias < 0) {
    const vencidos = Math.abs(dias);
    return `Venció hace ${vencidos} ${vencidos === 1 ? 'día' : 'días'}`;
  }
  if (dias === 0) return 'Vence hoy';
  if (dias <= 7) return `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  const fecha = fechaCorta.format(new Date(`${negocio.pagadoHasta}T12:00:00Z`)).replaceAll('.', '');
  return `Al día hasta el ${fecha}`;
}

export function mesSiguiente(fecha: string): string {
  const destino = new Date(`${fecha}T12:00:00Z`);
  const dia = destino.getUTCDate();
  destino.setUTCDate(1);
  destino.setUTCMonth(destino.getUTCMonth() + 2, 0);
  destino.setUTCDate(Math.min(dia, destino.getUTCDate()));
  return destino.toISOString().slice(0, 10);
}
