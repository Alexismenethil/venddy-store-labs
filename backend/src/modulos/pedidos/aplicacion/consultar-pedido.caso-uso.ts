import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { BuscadorDeNegocio, FirmaDeSeguimiento, RepositorioDePedidos } from './puertos';

function pedidoNoEncontrado() {
  return new ErrorDeDominio(
    'no-encontrado',
    'pedido-no-encontrado',
    'No se encontró el pedido solicitado.',
  );
}

export class ConsultarPedidoCasoUso {
  constructor(
    private readonly negocios: BuscadorDeNegocio,
    private readonly trabajo: UnidadDeTrabajo,
    private readonly repositorio: RepositorioDePedidos,
    private readonly firma: FirmaDeSeguimiento,
  ) {}

  async ejecutar(subdominio: string, pedidoId: string, clave: string) {
    const negocio = await this.negocios.ejecutar(subdominio);
    if (!negocio || !this.firma.verificar(negocio.id, pedidoId, clave)) throw pedidoNoEncontrado();
    const pedido = await this.trabajo.ejecutar(negocio.id, (tx) =>
      this.repositorio.buscar(tx, pedidoId),
    );
    if (!pedido) throw pedidoNoEncontrado();
    return pedido;
  }
}
