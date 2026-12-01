import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { ResumenDeExistencia } from './consulta-de-existencias';

export interface OperadorDeStock {
  negocioId: string;
  persona: { nombre: string };
}

export type ActivacionDeStock = { cantidad: number } & (
  | { productoId: string; toppingId?: never }
  | { productoId?: never; toppingId: string }
);

export interface ExistenciaControlada extends ResumenDeExistencia {
  nombre: string;
  foto: string | null;
  tipo: 'producto' | 'topping';
}

export interface MovimientoDeExistencia {
  id: string;
  tipo: string;
  cantidad: number;
  nota: string;
  autor: string | null;
  pedidoNumero: number | null;
  creadoEn: Date;
}

export interface RepositorioDeInventario {
  listar(tx: Transaccion): Promise<ExistenciaControlada[]>;
  activar(
    tx: Transaccion,
    negocioId: string,
    datos: ActivacionDeStock,
  ): Promise<{ id: string; delta: number } | null>;
  desactivar(tx: Transaccion, id: string): Promise<boolean>;
  buscar(tx: Transaccion, id: string): Promise<ExistenciaControlada | null>;
  bloquearClave(tx: Transaccion, negocioId: string, clave: string): Promise<void>;
  bloquear(tx: Transaccion, id: string): Promise<{ cantidad: number } | null>;
  buscarPorClave(
    tx: Transaccion,
    clave: string,
  ): Promise<{ movimiento: MovimientoDeExistencia; huella: string | null } | null>;
  cambiarCantidad(tx: Transaccion, id: string, cantidad: number): Promise<void>;
  registrar(
    tx: Transaccion,
    datos: {
      negocioId: string;
      existenciaId: string;
      cantidad: number;
      motivo: 'conteo' | 'entrada' | 'merma';
      nota: string;
      autor: string;
      clave?: string;
      huella?: string;
    },
  ): Promise<MovimientoDeExistencia>;
  historial(tx: Transaccion, id: string, antes?: string): Promise<MovimientoDeExistencia[]>;
}
