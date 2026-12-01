import type { ComandaDeCocina, TableroDeCocina } from '@/lib/api';

export type OperacionDeCocina =
  | { tipo: 'comanda'; id: string; estado: ComandaDeCocina['estado']; tiempo: string }
  | { tipo: 'entrega'; id: string };

export function anticipar(tablero: TableroDeCocina, operacion: OperacionDeCocina): TableroDeCocina {
  if (operacion.tipo === 'entrega')
    return {
      ...tablero,
      comandas: tablero.comandas.map((comanda) =>
        comanda.pedidoId === operacion.id ? { ...comanda, estadoPedido: 'entregado' } : comanda,
      ),
    };
  const comanda = tablero.comandas.find(({ id }) => id === operacion.id);
  if (!comanda || comanda.estadoPedido === 'entregado' || comanda.estado === operacion.estado)
    return tablero;
  const estacion = tablero.estaciones.find(({ id }) => id === comanda.estacionId)?.nombre;
  const faltan = [
    ...new Set([
      ...comanda.faltan.filter((nombre) => nombre !== estacion),
      ...(operacion.estado === 'pendiente' && estacion ? [estacion] : []),
    ]),
  ];
  const estadoPedido = faltan.length > 0 ? 'en_preparacion' : 'listo';
  return {
    ...tablero,
    comandas: tablero.comandas.map((fila) => {
      if (fila.pedidoId !== comanda.pedidoId) return fila;
      const nombre = tablero.estaciones.find(({ id }) => id === fila.estacionId)?.nombre;
      const otras = faltan.filter((pendiente) => pendiente !== nombre);
      if (fila.id !== comanda.id) return { ...fila, faltan: otras, estadoPedido };
      return {
        ...fila,
        faltan: otras,
        estadoPedido,
        estado: operacion.estado,
        listaEn: operacion.estado === 'lista' ? operacion.tiempo : null,
      };
    }),
  };
}

const FORMATO_HORA = new Intl.DateTimeFormat('es-PE', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'America/Lima',
});

export function horaDeCocina(ms: number | string) {
  return FORMATO_HORA.format(new Date(ms));
}

export function esperaDeComanda(comanda: ComandaDeCocina, ahora: number) {
  return Math.max(0, Math.floor((ahora - Date.parse(comanda.creadaEn)) / 60_000));
}
