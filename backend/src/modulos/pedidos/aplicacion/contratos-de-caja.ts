import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { PedidoGuardado } from './puertos';

export interface PedidoParaCobro {
  id: string;
  mesaId: string;
  mesa: string;
  cobroId: string | null;
  estado: PedidoGuardado['estado'];
  totalCentimos: number;
}

export interface CuentasPorCobrar {
  listar(tx: Transaccion): Promise<{ mesaId: string; pedido: PedidoGuardado }[]>;
  delCobro(tx: Transaccion, cobroId: string): Promise<PedidoGuardado[]>;
}

export interface CierreDePedidos {
  bloquearParaCobro(tx: Transaccion, ids: string[]): Promise<PedidoParaCobro[]>;
  marcarCobrados(tx: Transaccion, ids: string[], cobroId: string): Promise<void>;
}
