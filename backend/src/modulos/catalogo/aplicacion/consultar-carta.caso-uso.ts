import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { NegocioPublico } from '../../plataforma';
import { armarCarta, type CartaPublica, type RepositorioDeCarta } from '../dominio/carta/carta';

export interface BuscadorDeNegocios {
  ejecutar(subdominio: string): Promise<NegocioPublico | null>;
}

export class ConsultarCartaCasoUso {
  constructor(
    private readonly negocios: BuscadorDeNegocios,
    private readonly cartas: RepositorioDeCarta,
  ) {}

  async ejecutar(subdominio: string): Promise<CartaPublica> {
    const negocio = await this.negocios.ejecutar(subdominio);
    if (!negocio) {
      throw new ErrorDeDominio(
        'no-encontrado',
        'negocio-no-encontrado',
        'No hay un negocio activo con ese subdominio.',
      );
    }
    return armarCarta(negocio, await this.cartas.leer(negocio.id));
  }
}
