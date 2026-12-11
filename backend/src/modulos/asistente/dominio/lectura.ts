import { lista, objeto, texto } from './respuesta';

export interface LecturaDeVentas {
  titular: string;
  hallazgos: string[];
  sugerencia: string;
}

interface Totales {
  ventasCentimos: number;
  comprobantes: number;
}

export interface ResumenDeVentas {
  desde: string;
  hasta: string;
  resumen: Totales & { ticketPromedioCentimos: number; unidades: number };
  referencia: {
    ventasCentimos: number;
    variaciones: {
      ventas: number | null;
      comprobantes: number | null;
      ticketPromedio: number | null;
    };
  };
  porDia: readonly (Totales & { fecha: string })[];
  porHora: readonly (Totales & { hora: number })[];
  mediosDePago: readonly { medio: string; montoCentimos: number; cobros: number }[];
  productos: readonly { nombre: string; unidades: number; importeCentimos: number }[];
  anulados: { pedidos: number; totalCentimos: number };
}

export const ESQUEMA_DE_LECTURA = {
  type: 'object',
  properties: {
    titular: { type: 'string', description: 'Una línea con lo más importante del periodo.' },
    hallazgos: { type: 'array', items: { type: 'string' }, description: 'De uno a tres.' },
    sugerencia: { type: 'string', description: 'Una acción práctica para el siguiente periodo.' },
  },
  required: ['titular', 'hallazgos', 'sugerencia'],
};

const soles = (centimos: number) => `S/ ${(centimos / 100).toFixed(2)}`;
const cambio = (valor: number | null) =>
  valor === null ? 'sin periodo anterior' : `${valor >= 0 ? '+' : ''}${Math.round(valor * 100)} %`;
const unir = (partes: string[]) => (partes.length > 0 ? partes.join('; ') : 'ninguno');

export function datosDeVentas(reporte: ResumenDeVentas) {
  const { resumen, referencia } = reporte;
  const horas = [...reporte.porHora]
    .filter(({ ventasCentimos }) => ventasCentimos > 0)
    .sort((a, b) => b.ventasCentimos - a.ventasCentimos)
    .slice(0, 3)
    .map(({ hora, ventasCentimos }) => `${hora}:00 con ${soles(ventasCentimos)}`);
  const dias = reporte.porDia
    .filter(({ ventasCentimos }) => ventasCentimos > 0)
    .slice(-31)
    .map(({ fecha, ventasCentimos }) => `${fecha} ${soles(ventasCentimos)}`);
  return [
    `Periodo: del ${reporte.desde} al ${reporte.hasta}.`,
    `Ventas: ${soles(resumen.ventasCentimos)} en ${resumen.comprobantes} comprobantes, ticket promedio ${soles(resumen.ticketPromedioCentimos)} y ${resumen.unidades} unidades.`,
    `Periodo anterior: ${soles(referencia.ventasCentimos)}; ventas ${cambio(referencia.variaciones.ventas)}, comprobantes ${cambio(referencia.variaciones.comprobantes)}, ticket ${cambio(referencia.variaciones.ticketPromedio)}.`,
    `Productos más vendidos: ${unir(reporte.productos.map(({ nombre, unidades, importeCentimos }) => `${nombre}, ${unidades} u. por ${soles(importeCentimos)}`))}.`,
    `Horas con más ventas: ${unir(horas)}.`,
    `Ventas por día: ${unir(dias)}.`,
    `Medios de pago: ${unir(reporte.mediosDePago.filter(({ cobros }) => cobros > 0).map(({ medio, montoCentimos }) => `${medio} ${soles(montoCentimos)}`))}.`,
    `Anulados: ${reporte.anulados.pedidos} pedidos por ${soles(reporte.anulados.totalCentimos)}.`,
  ];
}

export function instruccionesDeLectura(reporte: ResumenDeVentas) {
  return [
    'Eres el asistente de Venddy Store y explicas las ventas de un negocio de comida a su dueño.',
    'Escribe en español del Perú, con tono cercano y concreto, sin tecnicismos.',
    'Usa solo las cifras de abajo; no inventes datos. Escribe los montos como S/ 12.50.',
    'Devuelve un titular de una línea, de uno a tres hallazgos y una sugerencia práctica.',
    'Si no hubo ventas, dilo con amabilidad y sugiere compartir el QR de la carta.',
    '',
    ...datosDeVentas(reporte),
  ].join('\n');
}

export function normalizarLectura(bruta: unknown): LecturaDeVentas {
  const datos = objeto(bruta);
  const titular = texto(datos.titular, 140);
  const hallazgos = lista(datos.hallazgos)
    .map((hallazgo) => texto(hallazgo, 240))
    .filter(Boolean)
    .slice(0, 3);
  const sugerencia = texto(datos.sugerencia, 240);
  if (!titular || hallazgos.length === 0 || !sugerencia) {
    throw new Error('La lectura no trae titular, hallazgos ni sugerencia.');
  }
  return { titular, hallazgos, sugerencia };
}
