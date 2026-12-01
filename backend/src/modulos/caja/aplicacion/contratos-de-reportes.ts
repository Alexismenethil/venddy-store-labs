import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { MedioDePago } from '../dominio/operacion';

export interface PeriodoLocal {
  desde: string;
  hasta: string;
  zonaHoraria: string;
}

export interface VentaAgrupada {
  fecha: string;
  hora: number;
  ventasCentimos: number;
  comprobantes: number;
}

export interface PagoPorMedio {
  medio: MedioDePago;
  montoCentimos: number;
  cobros: number;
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

export interface ComprobanteDelPeriodo {
  creadoEn: Date;
  numero: number;
  mesa: string;
  cajero: string;
  totalCentimos: number;
  vueltoCentimos: number;
  pagos: Partial<Record<MedioDePago, number>>;
}

export interface VentasDelPeriodo {
  ventas(tx: Transaccion, periodo: PeriodoLocal): Promise<VentaAgrupada[]>;
  mediosDePago(tx: Transaccion, periodo: PeriodoLocal): Promise<PagoPorMedio[]>;
  turnos(tx: Transaccion, periodo: PeriodoLocal): Promise<TurnoDelPeriodo[]>;
  comprobantes(tx: Transaccion, periodo: PeriodoLocal): Promise<ComprobanteDelPeriodo[]>;
}
