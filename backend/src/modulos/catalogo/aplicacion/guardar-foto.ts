import type { AdministrarCatalogo, TipoDeFoto } from './administracion-del-catalogo';

export interface ProcesadorDeFotos {
  convertir(tipo: TipoDeFoto, bytes: Buffer): Promise<Buffer>;
}

export interface AlmacenDeFotos {
  guardar(negocioId: string, tipo: TipoDeFoto, bytes: Buffer): Promise<string>;
}

export class GuardarFoto {
  constructor(
    private readonly catalogo: AdministrarCatalogo,
    private readonly procesador: ProcesadorDeFotos,
    private readonly almacen: AlmacenDeFotos,
  ) {}

  async ejecutar(negocioId: string, tipo: TipoDeFoto, id: string, bytes: Buffer) {
    const webp = await this.procesador.convertir(tipo, bytes);
    const foto = await this.almacen.guardar(negocioId, tipo, webp);
    await this.catalogo.guardarFoto(negocioId, tipo, id, foto);
    return { foto };
  }
}
