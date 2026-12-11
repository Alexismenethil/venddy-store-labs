import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';

export interface EstacionPrincipal {
  crear(tx: Transaccion, negocioId: string): Promise<void>;
}
