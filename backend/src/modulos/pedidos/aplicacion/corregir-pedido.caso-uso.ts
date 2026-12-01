import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { LineaPorDevolver, ReservaDeExistencias } from '../../inventario';
import { estadoDelPedido } from '../dominio/comanda';
import type { NotificadorDePedidos, RepositorioDePedidos } from './puertos';
import type { AvisoDeComanda, PedidoEnCocina, RepositorioDeComandas } from './puertos-de-cocina';

export interface AccesoDeCorreccion {
  negocioId: string;
  persona: { id: string; nombre: string };
}

interface LineaEditable {
  indice: number;
  cantidad: number;
  productoId: string;
  toppingIds: string[];
  estacionId: string;
  precioUnitarioCentimos: bigint;
}

export interface RepositorioDeCorrecciones {
  ver(tx: Transaccion, id: string): Promise<{ cobroId: string | null; lineas: LineaEditable[] }>;
  retirar(
    tx: Transaccion,
    datos: {
      negocioId: string;
      pedidoId: string;
      indice: number;
      cantidad: number;
      devueltas: number;
      motivo: string;
      personalId: string;
      anulacion: boolean;
      subtotalCentimos: bigint;
    },
  ): Promise<string>;
  anularComanda(tx: Transaccion, id: string): Promise<void>;
  guardarPedido(
    tx: Transaccion,
    id: string,
    estado: PedidoEnCocina['estado'],
    totalCentimos: bigint,
    anulacion?: { motivo: string; personalId: string },
  ): Promise<void>;
}

type Cambio = { tipo: 'anulacion' } | { tipo: 'retiro'; indice: number; cantidad: number };

interface Dependencias {
  trabajo: UnidadDeTrabajo;
  pedidos: RepositorioDePedidos;
  correcciones: RepositorioDeCorrecciones;
  comandas: RepositorioDeComandas;
  inventario: ReservaDeExistencias;
  notificador: NotificadorDePedidos;
  avisarFallo: (id: string) => void;
}

export class CorregirPedido {
  constructor(private readonly deps: Dependencias) {}

  anular(acceso: AccesoDeCorreccion, id: string, motivo: string) {
    return this.aplicar(acceso, id, motivo, { tipo: 'anulacion' });
  }

  retirar(
    acceso: AccesoDeCorreccion,
    id: string,
    indice: number,
    cantidad: number,
    motivo: string,
  ) {
    return this.aplicar(acceso, id, motivo, { tipo: 'retiro', indice, cantidad });
  }

  private async aplicar(acceso: AccesoDeCorreccion, id: string, motivo: string, cambio: Cambio) {
    const { trabajo, pedidos, correcciones, comandas, notificador, avisarFallo } = this.deps;
    const { negocioId } = acceso;
    const { pedido, avisos } = await trabajo.ejecutar(negocioId, async (tx) => {
      const [bloqueado] = await comandas.bloquearPedidos(tx, [id]);
      if (!bloqueado)
        throw new ErrorDeDominio(
          'no-encontrado',
          'pedido-no-encontrado',
          'No se encontró el pedido solicitado.',
        );
      const detalle = await correcciones.ver(tx, id);
      if (detalle.cobroId)
        throw new ErrorDeDominio('conflicto', 'pedido-cobrado', 'El pedido ya fue cobrado.');
      const destino = new Map<number, number>();
      if (cambio.tipo === 'anulacion') {
        for (const linea of detalle.lineas) if (linea.cantidad > 0) destino.set(linea.indice, 0);
      } else {
        const linea = detalle.lineas.find((fila) => fila.indice === cambio.indice);
        if (!linea)
          throw new ErrorDeDominio(
            'no-encontrado',
            'linea-no-encontrada',
            'No se encontró la línea del pedido.',
          );
        if (cambio.cantidad > linea.cantidad)
          throw new ErrorDeDominio(
            'regla-incumplida',
            'cantidad-no-valida',
            'Solo puedes reducir la cantidad de la línea.',
          );
        if (cambio.cantidad < linea.cantidad) destino.set(linea.indice, cambio.cantidad);
      }
      const avisos =
        destino.size > 0
          ? await this.retirarLineas(tx, bloqueado, detalle.lineas, destino, acceso, motivo)
          : [];
      const pedido = await pedidos.buscar(tx, id);
      if (!pedido) throw new Error('No se recuperó el pedido bloqueado.');
      return { pedido, avisos };
    });
    if (avisos.length > 0) {
      try {
        await notificador.comandasActualizadas(avisos);
      } catch {
        avisarFallo(id);
      }
    }
    return pedido;
  }

  private async retirarLineas(
    tx: Transaccion,
    pedido: PedidoEnCocina,
    lineas: LineaEditable[],
    destino: Map<number, number>,
    { negocioId, persona }: AccesoDeCorreccion,
    motivo: string,
  ): Promise<AvisoDeComanda[]> {
    const { comandas, correcciones, inventario } = this.deps;
    const originales = await comandas.delPedido(tx, pedido.id);
    const porEstacion = new Map(originales.map((comanda) => [comanda.estacionId, comanda]));
    const activas = new Set<string>();
    const afectadas = new Set<string>();
    const devoluciones: LineaPorDevolver[] = [];
    let total = 0n;
    const anulacion = lineas.every(
      ({ indice, cantidad }) => (destino.get(indice) ?? cantidad) === 0,
    );

    for (const linea of lineas) {
      const { indice, cantidad, estacionId, precioUnitarioCentimos } = linea;
      const quedan = destino.get(indice) ?? cantidad;
      const subtotalCentimos = BigInt(quedan) * precioUnitarioCentimos;
      total += subtotalCentimos;
      if (quedan > 0) activas.add(estacionId);
      if (quedan === cantidad) continue;
      const comanda = porEstacion.get(estacionId);
      if (!comanda) throw new Error('La línea del pedido carece de comanda.');
      const retiradas = cantidad - quedan;
      const devueltas = comanda.estado === 'pendiente' ? retiradas : 0;
      const origenId = await correcciones.retirar(tx, {
        negocioId,
        pedidoId: pedido.id,
        indice,
        cantidad: retiradas,
        devueltas,
        motivo,
        personalId: persona.id,
        anulacion,
        subtotalCentimos,
      });
      if (devueltas)
        devoluciones.push({
          origenId,
          indice,
          productoId: linea.productoId,
          toppingIds: linea.toppingIds,
          cantidad: devueltas,
        });
      afectadas.add(estacionId);
    }

    await inventario.devolver(tx, negocioId, pedido.id, pedido.numero, persona, devoluciones);
    const avisos: AvisoDeComanda[] = [];
    for (const comanda of originales) {
      if (!afectadas.has(comanda.estacionId)) continue;
      if (!activas.has(comanda.estacionId)) {
        await correcciones.anularComanda(tx, comanda.id);
        comanda.estado = 'anulada';
      }
      avisos.push({
        comandaId: comanda.id,
        estacionId: comanda.estacionId,
        estado: comanda.estado,
        pedidoId: pedido.id,
        numero: pedido.numero,
      });
    }
    const estado = anulacion ? 'anulado' : estadoDelPedido(originales, pedido.estado);
    await correcciones.guardarPedido(
      tx,
      pedido.id,
      estado,
      total,
      anulacion ? { motivo, personalId: persona.id } : undefined,
    );
    // Si cambian los pendientes de otra estación, su despacho relee el pedido.
    for (const comanda of originales)
      if (comanda.estado !== 'anulada' && !afectadas.has(comanda.estacionId))
        avisos.push({
          comandaId: comanda.id,
          estacionId: comanda.estacionId,
          estado: comanda.estado,
          pedidoId: pedido.id,
          numero: pedido.numero,
        });
    return avisos;
  }
}
