import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { IdDePaleta } from '../dominio/tema/paletas';
import type { RepositorioDeCatalogo } from './administracion-del-catalogo';

export interface CartaParaAbrir {
  paleta?: string;
  secciones: {
    nombre: string;
    productos: {
      nombre: string;
      descripcion?: string;
      tamanos: { nombre: string; precioCentimos: number }[];
    }[];
  }[];
}

export class CartaInicial {
  constructor(
    private readonly repositorio: Pick<
      RepositorioDeCatalogo,
      'crearSeccion' | 'crearProducto' | 'guardarTema'
    >,
  ) {}

  async crear(tx: Transaccion, negocioId: string, { paleta, secciones }: CartaParaAbrir) {
    if (paleta) {
      await this.repositorio.guardarTema(tx, negocioId, { paleta: paleta as IdDePaleta });
    }
    for (const seccion of secciones) {
      const creada = (await this.repositorio.crearSeccion(tx, negocioId, seccion.nombre)) as {
        id: string;
      };
      for (const { nombre, descripcion, tamanos } of seccion.productos) {
        await this.repositorio.crearProducto(tx, negocioId, {
          seccionId: creada.id,
          nombre,
          descripcion: descripcion || null,
          tamanos: tamanos.map((tamano) => ({ ...tamano, saboresMaximos: 0 })),
        });
      }
    }
  }
}
