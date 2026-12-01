import type { CanalDeTiempoReal } from '../../../compartido/infraestructura/tiempo-real';
import type { NotificadorDePedidos } from '../aplicacion/puertos';
import type { AvisoDeComanda } from '../aplicacion/puertos-de-cocina';

export class NotificadorSocketIo implements NotificadorDePedidos {
  constructor(
    private readonly canal: CanalDeTiempoReal,
    private readonly bitacora: NotificadorDePedidos,
  ) {}

  async pedidoRegistrado(evento: Parameters<NotificadorDePedidos['pedidoRegistrado']>[0]) {
    await this.bitacora.pedidoRegistrado(evento);
    this.emitir('comanda:nueva', evento.comandas);
  }

  async comandasActualizadas(comandas: AvisoDeComanda[]) {
    await this.bitacora.comandasActualizadas(comandas);
    this.emitir('comanda:actualizada', comandas);
  }

  private emitir(evento: string, comandas: AvisoDeComanda[]) {
    for (const { estacionId, ...aviso } of comandas) this.canal.emitir(estacionId, evento, aviso);
  }
}
