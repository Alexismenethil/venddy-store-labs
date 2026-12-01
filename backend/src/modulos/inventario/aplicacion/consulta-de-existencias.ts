import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';

export interface ResumenDeExistencia {
  id: string;
  productoId: string | null;
  toppingId: string | null;
  cantidad: number;
}

export interface ConsultaDeExistencias {
  activas(tx: Transaccion): Promise<ResumenDeExistencia[]>;
  tieneHistorial(tx: Transaccion, tipo: 'producto' | 'topping', id: string): Promise<boolean>;
}
