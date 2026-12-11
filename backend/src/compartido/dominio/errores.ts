export type TipoDeError =
  | 'no-encontrado'
  | 'conflicto'
  | 'regla-incumplida'
  | 'no-autenticado'
  | 'prohibido'
  | 'no-disponible'
  | 'limite-alcanzado';

export class ErrorDeDominio extends Error {
  override readonly name = 'ErrorDeDominio';

  constructor(
    readonly tipo: TipoDeError,
    readonly codigo: string,
    mensaje: string,
  ) {
    super(mensaje);
  }
}
