export type Ambito =
  | { tipo: 'negocio'; negocioId: string }
  | { tipo: 'operador'; correo: string }
  | { tipo: 'alta'; correo: string };

export const LIMITES_DIARIOS: Record<Ambito['tipo'], number> = {
  negocio: 20,
  operador: 50,
  alta: 5,
};

export interface Cupo {
  usadas: number;
  limite: number;
  quedan: number;
}

export function claveDe(ambito: Ambito) {
  return ambito.tipo === 'negocio'
    ? `negocio:${ambito.negocioId}`
    : `${ambito.tipo}:${ambito.correo.trim().toLowerCase()}`;
}

export function cupoDe(ambito: Ambito, usadas: number): Cupo {
  const limite = LIMITES_DIARIOS[ambito.tipo];
  return { usadas, limite, quedan: Math.max(0, limite - usadas) };
}

export function hoyEnLima(ahora: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(ahora);
}
