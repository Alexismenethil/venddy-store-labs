import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { PedidosDeClientes } from '../../pedidos';
import { esFrecuente, inicioDeFrecuencia } from '../dominio/cliente';
import type { RepositorioDeClientes } from './puertos';

const CLIENTES_LEIDOS = 500;
const CLIENTES_MOSTRADOS = 100;

export class ClientesDelNegocio {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly clientes: RepositorioDeClientes,
    private readonly pedidos: PedidosDeClientes,
  ) {}

  listar(negocioId: string, buscar?: string) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      const desde = inicioDeFrecuencia(new Date());
      const fichas = await this.clientes.listar(tx, buscar?.trim() || undefined, CLIENTES_LEIDOS);
      const indicadores = await this.pedidos.indicadores(tx, desde);
      const conteo = await this.clientes.contar(tx, desde);
      const porCliente = new Map(indicadores.map((fila) => [fila.clienteId, fila]));
      const clientes = fichas
        .map((ficha) => {
          const fila = porCliente.get(ficha.id);
          const pedidosRecientes = fila?.pedidosRecientes ?? 0;
          return {
            ...ficha,
            pedidos: fila?.pedidos ?? 0,
            pedidosRecientes,
            gastoCentimos: fila?.gastoCentimos ?? 0,
            ultimoPedidoEn: fila?.ultimoPedidoEn ?? null,
            frecuente: esFrecuente(pedidosRecientes),
          };
        })
        .sort(
          (a, b) =>
            b.pedidosRecientes - a.pedidosRecientes ||
            b.pedidos - a.pedidos ||
            b.gastoCentimos - a.gastoCentimos ||
            a.nombre.localeCompare(b.nombre, 'es'),
        );
      return {
        resumen: {
          ...conteo,
          frecuentes: indicadores.filter(({ pedidosRecientes }) => esFrecuente(pedidosRecientes))
            .length,
        },
        clientes: clientes.slice(0, CLIENTES_MOSTRADOS),
      };
    });
  }
}
