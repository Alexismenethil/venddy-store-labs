import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';

export interface ConsultaDeSecciones {
  listar(transaccion: Transaccion): Promise<{ id: string; nombre: string }[]>;
}
