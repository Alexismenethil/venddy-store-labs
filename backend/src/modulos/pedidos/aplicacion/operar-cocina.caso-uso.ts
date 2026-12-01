import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { cambiarPreparacion, type EstadoDeComanda, estadoDelPedido } from '../dominio/comanda';
import type { NotificadorDePedidos } from './puertos';
import type {
  AvisoDeComanda,
  ComandaGuardada,
  PedidoEnCocina,
  PersonaDeCocina,
  RepositorioDeComandas,
  RepositorioDeEstaciones,
} from './puertos-de-cocina';

export interface AccesoDeCocina {
  negocioId: string;
  persona: PersonaDeCocina;
}

export class OperarCocina {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly estaciones: RepositorioDeEstaciones,
    private readonly comandas: RepositorioDeComandas,
    private readonly notificador: NotificadorDePedidos,
    private readonly avisarFallo: (pedidoId: string) => void,
  ) {}

  estacionesVisibles({ negocioId, persona }: AccesoDeCocina) {
    return this.trabajo.ejecutar(negocioId, (tx) => this.estaciones.visibles(tx, persona));
  }

  tablero({ negocioId, persona }: AccesoDeCocina) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      const estaciones = await this.estaciones.visibles(tx, persona);
      const ahora = await this.comandas.ahora(tx);
      return {
        ahora: ahora.toISOString(),
        estaciones,
        comandas: await this.comandas.tablero(
          tx,
          estaciones.map(({ id }) => id),
          ahora,
        ),
      };
    });
  }

  async registrarVistas({ negocioId, persona }: AccesoDeCocina, ids: string[]) {
    await this.trabajo.ejecutar(negocioId, async (tx) => {
      const estaciones = await this.estaciones.visibles(tx, persona);
      const encontradas = (
        await this.comandas.encontrar(
          tx,
          ids,
          estaciones.map(({ id }) => id),
        )
      ).filter(({ vistaEn }) => vistaEn === null);
      if (encontradas.length === 0) return;
      const pedidos = await this.comandas.bloquearPedidos(tx, [
        ...new Set(encontradas.map(({ pedidoId }) => pedidoId)),
      ]);
      await this.comandas.marcarVistas(
        tx,
        encontradas.map(({ id }) => id),
        await this.comandas.ahora(tx),
      );
      for (const pedido of pedidos) {
        if (pedido.estado === 'recibido')
          await this.comandas.cambiarPedido(tx, pedido.id, 'en_preparacion');
      }
    });
  }

  async cambiar(
    { negocioId, persona }: AccesoDeCocina,
    id: string,
    destino: Exclude<EstadoDeComanda, 'anulada'>,
  ) {
    const { resultado, avisos } = await this.trabajo.ejecutar(negocioId, async (tx) => {
      const estaciones = await this.estaciones.visibles(tx, persona);
      const [encontrada] = await this.comandas.encontrar(
        tx,
        [id],
        estaciones.map((e) => e.id),
      );
      if (!encontrada) throw comandaAusente();
      const [pedido] = await this.comandas.bloquearPedidos(tx, [encontrada.pedidoId]);
      if (!pedido) throw comandaAusente();
      if (pedido.estado === 'entregado' || pedido.estado === 'anulado') throw pedidoCerrado();

      const comandas = await this.comandas.delPedido(tx, pedido.id);
      const actual = comandas.find((comanda) => comanda.id === id);
      if (!actual) throw comandaAusente();
      if (actual.estado === 'anulada') throw pedidoCerrado();
      if (actual.estado === destino)
        return { resultado: cambioConfirmado(actual, pedido.estado), avisos: [] };

      const cambiada = await this.comandas.cambiar(
        tx,
        id,
        cambiarPreparacion(destino, actual.vistaEn, await this.comandas.ahora(tx)),
      );
      const actualizadas = comandas.map((comanda) => (comanda.id === id ? cambiada : comanda));
      const estadoPedido = estadoDelPedido(actualizadas, pedido.estado);
      if (estadoPedido !== pedido.estado)
        await this.comandas.cambiarPedido(tx, pedido.id, estadoPedido);
      return {
        resultado: cambioConfirmado(cambiada, estadoPedido),
        avisos: actualizadas.map((comanda) => aviso(comanda, pedido)),
      };
    });
    await this.notificar(avisos);
    return resultado;
  }

  async entregar({ negocioId, persona }: AccesoDeCocina, id: string) {
    const avisos = await this.trabajo.ejecutar(negocioId, async (tx) => {
      const estaciones = await this.estaciones.visibles(tx, persona);
      const [pedido] = await this.comandas.bloquearPedidos(tx, [id]);
      const comandas = pedido ? await this.comandas.delPedido(tx, id) : [];
      const visibles = new Set(estaciones.map((estacion) => estacion.id));
      if (
        !pedido ||
        !comandas.some(({ estacionId, estado }) => estado !== 'anulada' && visibles.has(estacionId))
      )
        throw new ErrorDeDominio(
          'no-encontrado',
          'pedido-no-encontrado',
          'El pedido no existe en tus estaciones.',
        );
      if (pedido.estado === 'entregado') return [];
      if (pedido.estado === 'anulado') throw pedidoCerrado();
      if (pedido.estado !== 'listo')
        throw new ErrorDeDominio(
          'conflicto',
          'pedido-no-listo',
          'Aún hay estaciones preparando este pedido.',
        );
      await this.comandas.cambiarPedido(tx, id, 'entregado');
      return comandas.map((comanda) => aviso(comanda, pedido));
    });
    await this.notificar(avisos);
    return { id, estadoPedido: 'entregado' as const };
  }

  private async notificar(avisos: AvisoDeComanda[]) {
    if (avisos.length === 0) return;
    try {
      await this.notificador.comandasActualizadas(avisos);
    } catch {
      this.avisarFallo(avisos[0]?.pedidoId ?? '');
    }
  }
}

function aviso(comanda: ComandaGuardada, pedido: PedidoEnCocina): AvisoDeComanda {
  return {
    comandaId: comanda.id,
    estacionId: comanda.estacionId,
    pedidoId: pedido.id,
    numero: pedido.numero,
    estado: comanda.estado,
  };
}

function cambioConfirmado(comanda: ComandaGuardada, estadoPedido: PedidoEnCocina['estado']) {
  return {
    id: comanda.id,
    estado: comanda.estado,
    estadoPedido,
    listaEn: comanda.listaEn?.toISOString() ?? null,
  };
}

function comandaAusente() {
  return new ErrorDeDominio(
    'no-encontrado',
    'comanda-no-encontrada',
    'La comanda no existe en tus estaciones.',
  );
}

function pedidoCerrado() {
  return new ErrorDeDominio('conflicto', 'pedido-cerrado', 'El pedido está cerrado.');
}
