import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';

export interface LineaPorReservar {
  indice: number;
  productoId: string;
  toppingIds: string[];
  cantidad: number;
}

export interface MovimientoDeReserva {
  existenciaId: string;
  cantidad: number;
}

export type DescuentoDeExistencias =
  | { faltantes: number[] }
  | { movimientos: MovimientoDeReserva[] };

export interface LineaPorDevolver extends LineaPorReservar {
  origenId: string;
}

export interface ReservaDeExistencias {
  devolver(
    tx: Transaccion,
    negocioId: string,
    pedidoId: string,
    pedidoNumero: number,
    persona: { id: string; nombre: string },
    lineas: readonly LineaPorDevolver[],
  ): Promise<void>;

  descontar(transaccion: Transaccion, lineas: LineaPorReservar[]): Promise<DescuentoDeExistencias>;
  registrar(
    transaccion: Transaccion,
    negocioId: string,
    pedidoId: string,
    pedidoNumero: number,
    movimientos: MovimientoDeReserva[],
  ): Promise<void>;
}
