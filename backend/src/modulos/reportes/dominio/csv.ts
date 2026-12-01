import { enHoraLocal } from './periodo';

export interface ComprobanteDelPeriodo<M extends string> {
  creadoEn: Date;
  numero: number;
  mesa: string;
  cajero: string;
  totalCentimos: number;
  vueltoCentimos: number;
  pagos: Partial<Record<M, number>>;
}

export interface FormatoDelCsv<M extends string> {
  medios: readonly M[];
  nota: (numero: number) => string;
}

const FORMULA = /^[=+\-@\t\r]/;
const ESPECIAL = /[",\r\n]/;

export function celdaDeTexto(valor: string): string {
  return celda(FORMULA.test(valor) ? `'${valor}` : valor);
}

function celda(valor: string): string {
  return ESPECIAL.test(valor) ? `"${valor.replaceAll('"', '""')}"` : valor;
}

const soles = (centimos: number) => (centimos / 100).toFixed(2);

export function csvDeVentas<M extends string>(
  comprobantes: readonly ComprobanteDelPeriodo<M>[],
  { medios, nota }: FormatoDelCsv<M>,
): string {
  const cabecera = ['fecha', 'hora', 'nota', 'mesa', 'cajero', 'total', ...medios, 'vuelto'];
  const filas = comprobantes.map((comprobante) => {
    const { fecha, hora } = enHoraLocal(comprobante.creadoEn);
    return [
      fecha,
      hora,
      nota(comprobante.numero),
      celdaDeTexto(comprobante.mesa),
      celdaDeTexto(comprobante.cajero),
      soles(comprobante.totalCentimos),
      ...medios.map((medio) => soles(comprobante.pagos[medio] ?? 0)),
      soles(comprobante.vueltoCentimos),
    ];
  });
  return `﻿${[cabecera, ...filas].map((fila) => fila.join(',')).join('\r\n')}\r\n`;
}
