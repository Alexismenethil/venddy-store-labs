import { ErrorDeDominio } from '../../../../compartido/dominio/errores';

export interface TamanoEditable {
  id?: string;
  nombre: string;
  precioCentimos: number;
  saboresMaximos: number;
  disponible?: boolean;
}

export interface ProductoEditable {
  seccionId: string;
  nombre: string;
  descripcion?: string | null;
  tamanos: TamanoEditable[];
  saborIds?: string[];
  toppings?: { id: string; incluido: boolean }[];
}

export function tamanosNoValidos(): never {
  throw new ErrorDeDominio(
    'regla-incumplida',
    'tamanos-no-validos',
    'Incluye de uno a ocho tamaños propios con nombres distintos y precios de S/ 0 a S/ 9 999.99.',
  );
}

export function validarProducto({ tamanos, saborIds = [], toppings = [] }: ProductoEditable) {
  const nombres = tamanos.map(({ nombre }) => nombre.trim().toLocaleLowerCase('es'));
  const ids = tamanos.flatMap(({ id }) => (id ? [id.toLowerCase()] : []));
  if (
    tamanos.length < 1 ||
    tamanos.length > 8 ||
    new Set(nombres).size !== nombres.length ||
    nombres.includes('') ||
    new Set(ids).size !== ids.length ||
    tamanos.some(
      ({ precioCentimos }) =>
        !Number.isInteger(precioCentimos) || precioCentimos < 0 || precioCentimos > 999999,
    )
  )
    tamanosNoValidos();
  if (tamanos.some(({ saboresMaximos }) => saboresMaximos > 0) && saborIds.length === 0)
    throw new ErrorDeDominio(
      'regla-incumplida',
      'sabores-requeridos',
      'Asigna al menos un sabor a este producto.',
    );
  if (
    new Set(saborIds.map((id) => id.toLowerCase())).size !== saborIds.length ||
    new Set(toppings.map(({ id }) => id.toLowerCase())).size !== toppings.length
  )
    throw new ErrorDeDominio(
      'regla-incumplida',
      'solicitud-invalida',
      'Cada sabor o topping se puede asignar una sola vez.',
    );
}

export function validarOrden(ids: readonly string[], actuales: readonly string[]) {
  const conjunto = new Set(ids);
  if (
    actuales.length !== ids.length ||
    conjunto.size !== actuales.length ||
    !actuales.every((id) => conjunto.has(id))
  )
    throw new ErrorDeDominio(
      'regla-incumplida',
      'orden-no-valido',
      'Incluye cada elemento de la lista exactamente una vez.',
    );
}
