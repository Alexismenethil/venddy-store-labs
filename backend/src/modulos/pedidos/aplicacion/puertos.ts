import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { Mesa } from '../dominio/mesa';
import type { LineaDePedido, Pedido } from '../dominio/pedido';

export interface BuscadorDeNegocio {
  ejecutar(subdominio: string): Promise<{ id: string } | null>;
}

export interface RepositorioDeMesas {
  buscar(transaccion: Transaccion, resumen: string): Promise<Mesa | null>;
}

export interface PedidoGuardado {
  id: string;
  numero: number;
  estado: 'recibido' | 'en_preparacion' | 'listo' | 'entregado' | 'anulado';
  mesa: string;
  totalCentimos: number;
  recibidoEn: string;
  lineas: LineaDePedido[];
}

export interface ClaveReclamada {
  huella: string;
  pedidoId: string | null;
}

export interface RepositorioDePedidos {
  guardar(
    transaccion: Transaccion,
    negocioId: string,
    mesa: Mesa,
    pedido: Pedido,
  ): Promise<PedidoGuardado>;
  buscar(transaccion: Transaccion, pedidoId: string): Promise<PedidoGuardado | null>;
  reclamar(
    transaccion: Transaccion,
    negocioId: string,
    clave: string,
    huella: string,
  ): Promise<ClaveReclamada | null>;
  completar(
    transaccion: Transaccion,
    negocioId: string,
    clave: string,
    pedidoId: string,
  ): Promise<void>;
}

export interface Resumidor {
  resumir(texto: string): string;
}

export interface FirmaDeSeguimiento {
  firmar(negocioId: string, pedidoId: string): string;
  verificar(negocioId: string, pedidoId: string, clave: string): boolean;
}

export interface NotificadorDePedidos {
  pedidoRegistrado(evento: {
    negocioId: string;
    pedidoId: string;
    numero: number;
    mesa: string;
  }): Promise<void>;
}
