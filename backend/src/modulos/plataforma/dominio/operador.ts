export const HORAS_DE_SESION_DE_OPERADOR = 12;

export const esOperador = (correo: string, operadores: readonly string[]) =>
  operadores.includes(correo.toLowerCase());
