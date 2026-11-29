export type EstadoDeComanda = 'pendiente' | 'lista';
export type EstadoDePedido = 'recibido' | 'en_preparacion' | 'listo' | 'entregado' | 'anulado';

export interface Estacion {
  id: string;
  nombre: string;
  orden: number;
  activa: boolean;
}

export function estacionPrincipal<T extends Pick<Estacion, 'activa' | 'orden'>>(
  estaciones: readonly T[],
) {
  return estaciones.filter(({ activa }) => activa).sort((a, b) => a.orden - b.orden)[0];
}

interface Preparacion {
  estado: EstadoDeComanda;
  vistaEn: Date | null;
}

export function estadoDelPedido(
  comandas: readonly Preparacion[],
  actual: EstadoDePedido,
): EstadoDePedido {
  if (actual === 'entregado' || actual === 'anulado') return actual;
  if (comandas.length > 0 && comandas.every(({ estado }) => estado === 'lista')) return 'listo';
  return comandas.some(({ estado, vistaEn }) => estado === 'lista' || vistaEn !== null)
    ? 'en_preparacion'
    : 'recibido';
}

export function cambiarPreparacion(destino: EstadoDeComanda, vistaEn: Date | null, ahora: Date) {
  return {
    estado: destino,
    vistaEn: vistaEn ?? ahora,
    listaEn: destino === 'lista' ? ahora : null,
  };
}
