import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { Consumo } from '../dominio/pedido';
import type { PedidoGuardado } from './puertos';

export interface PedidoDelCliente {
  id: string;
  numero: number;
  estado: PedidoGuardado['estado'];
  consumo: Consumo;
  mesa: string;
  recibidoEn: string;
  totalCentimos: number;
  lineas: { producto: string; tamano: string; cantidad: number }[];
  seguimiento: string;
}

export interface IndicadoresDeCliente {
  clienteId: string;
  pedidos: number;
  pedidosRecientes: number;
  gastoCentimos: number;
  ultimoPedidoEn: string | null;
}

export interface PedidosDeClientes {
  historial(
    tx: Transaccion,
    negocioId: string,
    clienteId: string,
    limite: number,
  ): Promise<PedidoDelCliente[]>;
  indicadores(
    tx: Transaccion,
    recientesDesde: Date,
    clienteIds: readonly string[],
  ): Promise<IndicadoresDeCliente[]>;
  destacados(tx: Transaccion, recientesDesde: Date, limite: number): Promise<string[]>;
  frecuentes(tx: Transaccion, recientesDesde: Date, minimo: number): Promise<number>;
}
