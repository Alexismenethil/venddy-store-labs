import { diasDe, type Periodo, ZONA_HORARIA } from './periodo';

export interface VentaAgrupada {
  fecha: string;
  hora: number;
  ventasCentimos: number;
  comprobantes: number;
}

export interface PagoPorMedio<M extends string> {
  medio: M;
  montoCentimos: number;
  cobros: number;
}

export interface ProductoVendido {
  productoId: string;
  nombre: string;
  unidades: number;
  importeCentimos: number;
}

export interface TurnoDelPeriodo {
  id: string;
  abiertoEn: Date;
  cerradoEn: Date | null;
  fondoCentimos: number;
  esperadoCentimos: number | null;
  contadoCentimos: number | null;
  diferenciaCentimos: number | null;
  cobros: number;
}

export interface DatosDelReporte<M extends string> {
  periodo: Periodo;
  mediosDePago: readonly M[];
  referencia: Periodo;
  ventas: readonly VentaAgrupada[];
  ventasDeLaReferencia: readonly VentaAgrupada[];
  medios: readonly PagoPorMedio<M>[];
  productos: readonly ProductoVendido[];
  unidades: number;
  anulados: { pedidos: number; totalCentimos: number };
  turnos: readonly TurnoDelPeriodo[];
}

export const PRODUCTOS_DEL_RANKING = 10;

export function variacion(actual: number, anterior: number): number | null {
  return anterior > 0 ? (actual - anterior) / anterior : null;
}

function totales(ventas: readonly Pick<VentaAgrupada, 'ventasCentimos' | 'comprobantes'>[]) {
  const ventasCentimos = ventas.reduce((suma, v) => suma + v.ventasCentimos, 0);
  const comprobantes = ventas.reduce((suma, v) => suma + v.comprobantes, 0);
  return {
    ventasCentimos,
    comprobantes,
    ticketPromedioCentimos: comprobantes > 0 ? Math.round(ventasCentimos / comprobantes) : 0,
  };
}

export function armarReporte<M extends string>(datos: DatosDelReporte<M>) {
  const actual = totales(datos.ventas);
  const anterior = totales(datos.ventasDeLaReferencia);
  const agrupar = <K extends 'fecha' | 'hora'>(clave: K, valor: VentaAgrupada[K]) =>
    totales(datos.ventas.filter((venta) => venta[clave] === valor));
  return {
    ...datos.periodo,
    zonaHoraria: ZONA_HORARIA,
    resumen: { ...actual, unidades: datos.unidades },
    referencia: {
      ...datos.referencia,
      ...anterior,
      variaciones: {
        ventas: variacion(actual.ventasCentimos, anterior.ventasCentimos),
        comprobantes: variacion(actual.comprobantes, anterior.comprobantes),
        ticketPromedio: variacion(actual.ticketPromedioCentimos, anterior.ticketPromedioCentimos),
      },
    },
    porDia: diasDe(datos.periodo).map((fecha) => {
      const { ventasCentimos, comprobantes } = agrupar('fecha', fecha);
      return { fecha, ventasCentimos, comprobantes };
    }),
    porHora: Array.from({ length: 24 }, (_, hora) => {
      const { ventasCentimos, comprobantes } = agrupar('hora', hora);
      return { hora, ventasCentimos, comprobantes };
    }),
    mediosDePago: datos.mediosDePago.map(
      (medio) =>
        datos.medios.find((pago) => pago.medio === medio) ?? { medio, montoCentimos: 0, cobros: 0 },
    ),
    productos: [...datos.productos]
      .sort(
        (a, b) =>
          b.importeCentimos - a.importeCentimos ||
          b.unidades - a.unidades ||
          a.nombre.localeCompare(b.nombre, 'es'),
      )
      .slice(0, PRODUCTOS_DEL_RANKING),
    anulados: datos.anulados,
    turnos: datos.turnos,
  };
}

export type ReporteDeVentas = ReturnType<typeof armarReporte>;
