import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { ProductoEditable } from '../dominio/administracion/edicion';
import type { PreferenciasDeTema, ResultadoDelTema } from '../dominio/tema/tema';

export type Opcion = 'sabor' | 'topping';
export type TipoDeFoto = 'producto' | 'sabor' | 'fondo';
export type CambioDeSeccion = Partial<{ nombre: string; visible: boolean }>;
export type CambioDeProducto = Partial<{ visible: boolean; disponible: boolean }>;
export type CambioDeOpcion = Partial<{
  nombre: string;
  disponible: boolean;
  precioCentimos: number;
}>;
export type PreferenciasEditables = {
  [K in keyof Omit<PreferenciasDeTema, 'colores'>]?: PreferenciasDeTema[K] | null;
} & {
  colores?: { [K in keyof NonNullable<PreferenciasDeTema['colores']>]?: string | null } | null;
};
export interface Apariencia extends ResultadoDelTema {
  preferencias: PreferenciasDeTema;
  fotoDeFondo: string | null;
  platoDePortada: string | null;
}

export interface RepositorioDeCatalogo {
  protegerEscritura(tx: Transaccion, negocioId: string): Promise<void>;
  consultar(tx: Transaccion, negocioId: string): Promise<unknown>;
  crearSeccion(tx: Transaccion, negocioId: string, nombre: string): Promise<unknown>;
  cambiarSeccion(tx: Transaccion, id: string, datos: CambioDeSeccion): Promise<unknown>;
  eliminarSeccion(tx: Transaccion, id: string): Promise<void>;
  ordenarSecciones(tx: Transaccion, ids: string[]): Promise<void>;
  ordenarProductos(tx: Transaccion, id: string, ids: string[]): Promise<void>;
  crearProducto(tx: Transaccion, negocioId: string, datos: ProductoEditable): Promise<unknown>;
  editarProducto(
    tx: Transaccion,
    id: string,
    datos: ProductoEditable,
    version: number,
  ): Promise<unknown>;
  cambiarProducto(tx: Transaccion, id: string, datos: CambioDeProducto): Promise<unknown>;
  eliminarProducto(tx: Transaccion, id: string): Promise<void>;
  crearOpcion(
    tx: Transaccion,
    negocioId: string,
    tipo: Opcion,
    datos: CambioDeOpcion & { nombre: string },
  ): Promise<unknown>;
  cambiarOpcion(tx: Transaccion, tipo: Opcion, id: string, datos: CambioDeOpcion): Promise<unknown>;
  eliminarOpcion(tx: Transaccion, tipo: Opcion, id: string): Promise<void>;
  guardarTema(
    tx: Transaccion,
    negocioId: string,
    preferencias: PreferenciasEditables,
  ): Promise<Apariencia>;
  guardarPortada(
    tx: Transaccion,
    negocioId: string,
    productoId: string | null,
  ): Promise<Apariencia>;
  guardarFoto(
    tx: Transaccion,
    negocioId: string,
    tipo: TipoDeFoto,
    id: string,
    foto: string | null,
  ): Promise<void>;
}

export class AdministrarCatalogo {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly lectura: UnidadDeTrabajo,
    private readonly repositorio: RepositorioDeCatalogo,
    private readonly invalidar: (id: string) => void,
  ) {}

  consultar(negocioId: string) {
    return this.lectura.ejecutar(negocioId, (tx) => this.repositorio.consultar(tx, negocioId));
  }

  private async escribir<N>(
    negocioId: string,
    accion: (tx: Transaccion) => Promise<N>,
    conflicto?: ErrorDeDominio,
  ): Promise<N> {
    try {
      const datos = await this.trabajo.ejecutar(negocioId, async (tx) => {
        await this.repositorio.protegerEscritura(tx, negocioId);
        return accion(tx);
      });
      this.invalidar(negocioId);
      return datos;
    } catch (error) {
      // Prisma informa la violación de la clave diferida al confirmar la transacción.
      if (conflicto && error instanceof Error && 'code' in error && error.code === 'P2003')
        throw conflicto;
      throw error;
    }
  }

  crearSeccion(negocioId: string, nombre: string) {
    return this.escribir(negocioId, (tx) => this.repositorio.crearSeccion(tx, negocioId, nombre));
  }

  cambiarSeccion(negocioId: string, id: string, datos: CambioDeSeccion) {
    return this.escribir(negocioId, (tx) => this.repositorio.cambiarSeccion(tx, id, datos));
  }

  eliminarSeccion(negocioId: string, id: string) {
    return this.escribir(negocioId, (tx) => this.repositorio.eliminarSeccion(tx, id));
  }

  async ordenarSecciones(negocioId: string, ids: string[]) {
    await this.escribir(negocioId, (tx) => this.repositorio.ordenarSecciones(tx, ids));
    return { ids };
  }

  async ordenarProductos(negocioId: string, id: string, ids: string[]) {
    await this.escribir(negocioId, (tx) => this.repositorio.ordenarProductos(tx, id, ids));
    return { ids };
  }

  crearProducto(negocioId: string, datos: ProductoEditable) {
    return this.escribir(negocioId, (tx) => this.repositorio.crearProducto(tx, negocioId, datos));
  }

  editarProducto(
    negocioId: string,
    id: string,
    { version, ...datos }: ProductoEditable & { version: number },
  ) {
    return this.escribir(negocioId, (tx) =>
      this.repositorio.editarProducto(tx, id, datos, version),
    );
  }

  cambiarProducto(negocioId: string, id: string, datos: CambioDeProducto) {
    return this.escribir(negocioId, (tx) => this.repositorio.cambiarProducto(tx, id, datos));
  }

  eliminarProducto(negocioId: string, id: string) {
    return this.escribir(
      negocioId,
      (tx) => this.repositorio.eliminarProducto(tx, id),
      productoConMovimientos(),
    );
  }

  crearOpcion(negocioId: string, tipo: Opcion, datos: CambioDeOpcion & { nombre: string }) {
    return this.escribir(negocioId, (tx) =>
      this.repositorio.crearOpcion(tx, negocioId, tipo, datos),
    );
  }

  cambiarOpcion(negocioId: string, tipo: Opcion, id: string, datos: CambioDeOpcion) {
    return this.escribir(negocioId, (tx) => this.repositorio.cambiarOpcion(tx, tipo, id, datos));
  }

  eliminarOpcion(negocioId: string, tipo: Opcion, id: string) {
    return this.escribir(
      negocioId,
      (tx) => this.repositorio.eliminarOpcion(tx, tipo, id),
      opcionEnUso(),
    );
  }

  guardarTema(negocioId: string, preferencias: PreferenciasEditables) {
    return this.escribir(negocioId, (tx) =>
      this.repositorio.guardarTema(tx, negocioId, preferencias),
    );
  }

  guardarPortada(negocioId: string, productoId: string | null) {
    return this.escribir(negocioId, (tx) =>
      this.repositorio.guardarPortada(tx, negocioId, productoId),
    );
  }

  guardarFoto(negocioId: string, tipo: TipoDeFoto, id: string, foto: string | null) {
    return this.escribir(negocioId, (tx) =>
      this.repositorio.guardarFoto(tx, negocioId, tipo, id, foto),
    );
  }
}

export function productoConMovimientos() {
  return new ErrorDeDominio(
    'conflicto',
    'producto-con-movimientos',
    'El producto tiene historial de stock. Puedes ocultarlo.',
  );
}

export function opcionEnUso() {
  return new ErrorDeDominio(
    'conflicto',
    'opcion-en-uso',
    'Quita la opción de sus productos y revisa si tiene historial de stock.',
  );
}
