import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { ProductoGuardado, SaborGuardado } from '../dominio/carta/carta';

export type ProductoEnOferta = Pick<
  ProductoGuardado,
  'id' | 'nombre' | 'disponible' | 'tamanos' | 'toppings' | 'foto'
> & {
  seccionId: string;
  sabores: Omit<SaborGuardado, 'foto'>[];
};

export interface ConsultaDeOferta {
  leer(transaccion: Transaccion, ids: string[]): Promise<ReadonlyMap<string, ProductoEnOferta>>;
}
