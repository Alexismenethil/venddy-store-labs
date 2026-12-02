import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { IndicadoresDeCliente, PedidosDeClientes } from '../../pedidos';
import { esFrecuente, inicioDeFrecuencia, PEDIDOS_DE_FRECUENTE } from '../dominio/cliente';
import type { FichaDeCliente, PaginaPedida, RepositorioDeClientes } from './puertos';

const DESTACADOS = 3;

export interface ConsultaDeClientes extends Partial<PaginaPedida> {
  buscar?: string;
}

function conIndicadores(ficha: FichaDeCliente, fila: IndicadoresDeCliente | undefined) {
  const pedidosRecientes = fila?.pedidosRecientes ?? 0;
  return {
    ...ficha,
    pedidos: fila?.pedidos ?? 0,
    pedidosRecientes,
    gastoCentimos: fila?.gastoCentimos ?? 0,
    ultimoPedidoEn: fila?.ultimoPedidoEn ?? null,
    frecuente: esFrecuente(pedidosRecientes),
  };
}

export class ClientesDelNegocio {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly clientes: RepositorioDeClientes,
    private readonly pedidos: PedidosDeClientes,
  ) {}

  listar(negocioId: string, { buscar, numero = 1, tamano = 20 }: ConsultaDeClientes = {}) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      const desde = inicioDeFrecuencia(new Date());
      const filtro = buscar?.trim() || undefined;
      const { fichas, total } = await this.clientes.listar(tx, filtro, { numero, tamano });
      const idsDestacados = await this.pedidos.destacados(tx, desde, DESTACADOS);
      const enLaPagina = new Set(fichas.map(({ id }) => id));
      const fichasDestacadas = await this.clientes.fichas(
        tx,
        idsDestacados.filter((id) => !enLaPagina.has(id)),
      );
      const indicadores = await this.pedidos.indicadores(tx, desde, [
        ...new Set([...enLaPagina, ...idsDestacados]),
      ]);
      const conteo = await this.clientes.contar(tx, desde);
      const frecuentes = await this.pedidos.frecuentes(tx, desde, PEDIDOS_DE_FRECUENTE);
      const porCliente = new Map(indicadores.map((fila) => [fila.clienteId, fila]));
      const porId = new Map([...fichas, ...fichasDestacadas].map((ficha) => [ficha.id, ficha]));
      return {
        resumen: { ...conteo, frecuentes },
        destacados: idsDestacados.flatMap((id) => {
          const ficha = porId.get(id);
          return ficha ? [conIndicadores(ficha, porCliente.get(id))] : [];
        }),
        clientes: fichas.map((ficha) => conIndicadores(ficha, porCliente.get(ficha.id))),
        pagina: { numero, tamano, total, paginas: Math.ceil(total / tamano) },
      };
    });
  }
}
