import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { mesaNoValida } from '../dominio/mesa';
import type { BuscadorDeNegocio, RepositorioDeMesas } from './puertos';

export function negocioNoEncontrado() {
  return new ErrorDeDominio(
    'no-encontrado',
    'negocio-no-encontrado',
    'No hay un negocio activo con ese subdominio.',
  );
}

export class VerificarMesaCasoUso {
  constructor(
    private readonly negocios: BuscadorDeNegocio,
    private readonly trabajo: UnidadDeTrabajo,
    private readonly mesas: RepositorioDeMesas,
  ) {}

  async ejecutar(subdominio: string, resumen: string) {
    const negocio = await this.negocios.ejecutar(subdominio);
    if (!negocio) throw negocioNoEncontrado();
    const mesa = await this.trabajo.ejecutar(negocio.id, (tx) => this.mesas.buscar(tx, resumen));
    if (!mesa) throw mesaNoValida();
    return { nombre: mesa.nombre };
  }
}
