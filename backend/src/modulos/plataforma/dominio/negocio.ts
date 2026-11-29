import type { TipoDeNegocio } from '../../../compartido/dominio/tipo-de-negocio';

export type EstadoDeNegocio = 'activo' | 'suspendido';

export interface Negocio {
  id: string;
  nombre: string;
  subdominio: string;
  estado: EstadoDeNegocio;
  tipo: TipoDeNegocio;
}

export interface RepositorioDeNegocios {
  buscarPorSubdominio(subdominio: string): Promise<Negocio | null>;
}
