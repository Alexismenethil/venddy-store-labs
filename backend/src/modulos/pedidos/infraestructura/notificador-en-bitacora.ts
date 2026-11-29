import type { Logger } from 'pino';
import type { NotificadorDePedidos } from '../aplicacion/puertos';

export class NotificadorEnBitacora implements NotificadorDePedidos {
  constructor(private readonly bitacora: Logger) {}

  async pedidoRegistrado(evento: Parameters<NotificadorDePedidos['pedidoRegistrado']>[0]) {
    this.bitacora.info(evento, 'pedido-registrado');
  }

  async comandasActualizadas(
    comandas: Parameters<NotificadorDePedidos['comandasActualizadas']>[0],
  ) {
    this.bitacora.info({ comandas }, 'comandas-actualizadas');
  }
}
