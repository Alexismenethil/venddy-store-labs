import type { GeneradorDeTokens, Resumidor } from '../../../compartido/aplicacion/credenciales';
import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export interface MesaAdministrada {
  id: string;
  nombre: string;
  activa: boolean;
}
export type CambioDeMesa = Partial<Pick<MesaAdministrada, 'nombre' | 'activa'>>;
export interface MesasAdministrables {
  listar(tx: Transaccion): Promise<MesaAdministrada[]>;
  crear(
    tx: Transaccion,
    datos: { negocioId: string; nombre: string; tokenResumen: string },
  ): Promise<MesaAdministrada>;
  actualizar(
    tx: Transaccion,
    id: string,
    cambio: CambioDeMesa & { tokenResumen?: string },
  ): Promise<MesaAdministrada | null>;
}

const orden = new Intl.Collator('es', { numeric: true });

export class AdministrarMesas {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly mesas: MesasAdministrables,
    private readonly tokens: GeneradorDeTokens,
    private readonly resumidor: Resumidor,
  ) {}

  async listar(negocioId: string) {
    const mesas = await this.trabajo.ejecutar(negocioId, (tx) => this.mesas.listar(tx));
    return mesas.sort((a, b) => orden.compare(a.nombre, b.nombre));
  }

  async crear(negocioId: string, nombre: string) {
    const token = this.tokens.generar();
    const mesa = await this.trabajo.ejecutar(negocioId, (tx) =>
      this.mesas.crear(tx, {
        negocioId,
        nombre: nombre.trim(),
        tokenResumen: this.resumidor.resumir(token),
      }),
    );
    return { ...mesa, token };
  }

  cambiar(negocioId: string, id: string, cambio: CambioDeMesa) {
    return this.actualizar(negocioId, id, { ...cambio, nombre: cambio.nombre?.trim() });
  }

  async regenerar(negocioId: string, id: string) {
    const token = this.tokens.generar();
    const mesa = await this.actualizar(negocioId, id, {
      tokenResumen: this.resumidor.resumir(token),
    });
    return { ...mesa, token };
  }

  private async actualizar(
    negocioId: string,
    id: string,
    cambio: CambioDeMesa & { tokenResumen?: string },
  ) {
    const mesa = await this.trabajo.ejecutar(negocioId, (tx) =>
      this.mesas.actualizar(tx, id, cambio),
    );
    if (!mesa)
      throw new ErrorDeDominio('no-encontrado', 'mesa-no-encontrada', 'No se encontró esa mesa.');
    return mesa;
  }
}
