import type { TipoDeNegocio } from '../../../compartido/dominio/tipo-de-negocio';

export type EstadoDeNegocio = 'activo' | 'suspendido';

export interface Negocio {
  id: string;
  nombre: string;
  subdominio: string;
  estado: EstadoDeNegocio;
  tipo: TipoDeNegocio;
  pagadoHasta: string;
  correoDelDueno: string | null;
  creadoEn: Date;
}

export type CambioDeNegocio = Partial<Pick<Negocio, 'estado' | 'pagadoHasta'>>;

export interface RepositorioDeNegocios<Contexto = unknown> {
  buscarPorSubdominio(subdominio: string): Promise<Negocio | null>;
  buscarPorDueno(correo: string): Promise<Negocio | null>;
  listar(): Promise<Negocio[]>;
  nuevoId(): Promise<string>;
  crear(tx: Contexto, negocio: Omit<Negocio, 'creadoEn'>): Promise<Negocio>;
  bloquear(tx: Contexto, id: string): Promise<Negocio | null>;
  cambiar(tx: Contexto, id: string, cambio: CambioDeNegocio): Promise<Negocio>;
}
