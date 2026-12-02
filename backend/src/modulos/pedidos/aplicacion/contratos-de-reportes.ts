import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';

export interface PeriodoDePedidos {
  desde: string;
  hasta: string;
  zonaHoraria: string;
}

export interface ProductoVendido {
  productoId: string;
  nombre: string;
  unidades: number;
  importeCentimos: number;
  foto: string | null;
}

export interface PedidosAnulados {
  pedidos: number;
  totalCentimos: number;
}

export interface ProductosVendidos {
  productos(tx: Transaccion, periodo: PeriodoDePedidos, limite: number): Promise<ProductoVendido[]>;
  unidades(tx: Transaccion, periodo: PeriodoDePedidos): Promise<number>;
  anulados(tx: Transaccion, periodo: PeriodoDePedidos): Promise<PedidosAnulados>;
}
