import type { Negocio, RepositorioDeNegocios } from '../dominio/negocio';
import { esSubdominioValido } from '../dominio/subdominio';

export type NegocioPublico = Pick<Negocio, 'id' | 'nombre' | 'subdominio' | 'tipo'>;

export class BuscarNegocioPorSubdominioCasoUso {
  constructor(private readonly negocios: Pick<RepositorioDeNegocios, 'buscarPorSubdominio'>) {}

  async ejecutar(subdominio: string): Promise<NegocioPublico | null> {
    if (!esSubdominioValido(subdominio)) return null;
    const negocio = await this.negocios.buscarPorSubdominio(subdominio);
    if (negocio?.estado !== 'activo') return null;
    return {
      id: negocio.id,
      nombre: negocio.nombre,
      subdominio: negocio.subdominio,
      tipo: negocio.tipo,
    };
  }
}
