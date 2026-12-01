declare const transaccion: unique symbol;

export type Transaccion = { readonly [transaccion]: true };

export interface UnidadDeTrabajo {
  ejecutar<T>(negocioId: string, trabajo: (transaccion: Transaccion) => Promise<T>): Promise<T>;
}
