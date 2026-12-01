import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { PagoDeCobro, SaldosDelTurno, TotalesPorMedio } from '../dominio/operacion';

export interface OperadorDeCaja {
  negocioId: string;
  persona: { id: string; nombre: string };
}

export interface TurnoDeCaja extends SaldosDelTurno {
  id: string;
  aperturaPorId: string;
  abiertoEn: string;
  efectivoEsperadoCentimos: number;
  cobros: number;
  totalCobradoCentimos: number;
}

export interface SolicitudDeMovimiento {
  tipo: 'ingreso' | 'retiro';
  montoCentimos: number;
  concepto: string;
}

export interface MovimientoDeCaja extends SolicitudDeMovimiento {
  id: string;
  turnoId: string;
  personalId: string;
  creadoEn: string;
}

export interface Arqueo {
  turnoId: string;
  cerradoEn: string;
  esperadoCentimos: number;
  contadoCentimos: number;
  diferenciaCentimos: number;
  observacion: string;
  totalesPorMedio: TotalesPorMedio;
}

export interface RepositorioDeTurnos {
  abierto(tx: Transaccion, bloquear: boolean): Promise<string | null>;
  abrir(tx: Transaccion, acceso: OperadorDeCaja, fondoCentimos: number): Promise<string | null>;
  resumen(tx: Transaccion, id: string): Promise<TurnoDeCaja>;
  mover(
    tx: Transaccion,
    acceso: OperadorDeCaja,
    turnoId: string,
    movimiento: SolicitudDeMovimiento,
  ): Promise<MovimientoDeCaja>;
  cerrar(tx: Transaccion, autor: string, arqueo: Omit<Arqueo, 'cerradoEn'>): Promise<Arqueo>;
  turnoParaReimprimir(tx: Transaccion): Promise<string | null>;
}

export interface CobroGuardado {
  id: string;
  turnoId: string;
  numero: number;
  numeroDeNota: string;
  mesa: string;
  cajero: string;
  totalCentimos: number;
  vueltoCentimos: number;
  creadoEn: string;
  pagos: PagoDeCobro[];
}

export interface EntradaDeCobro {
  turnoId: string;
  numero: number;
  mesa: string;
  totalCentimos: number;
  vueltoCentimos: number;
  pagos: PagoDeCobro[];
}

export interface RepositorioDeCobros {
  reclamar(
    tx: Transaccion,
    negocioId: string,
    clave: string,
    huella: string,
  ): Promise<{ huella: string; cobroId: string | null } | null>;
  asignarNumero(tx: Transaccion, negocioId: string): Promise<number>;
  registrar(tx: Transaccion, acceso: OperadorDeCaja, datos: EntradaDeCobro): Promise<CobroGuardado>;
  completar(tx: Transaccion, negocioId: string, clave: string, cobroId: string): Promise<void>;
  buscar(tx: Transaccion, id: string): Promise<CobroGuardado | null>;
  listar(tx: Transaccion, turnoId: string): Promise<CobroGuardado[]>;
}
