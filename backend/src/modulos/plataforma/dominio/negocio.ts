export type EstadoDeNegocio = 'activo' | 'suspendido';

export interface Negocio {
  id: string;
  nombre: string;
  subdominio: string;
  estado: EstadoDeNegocio;
}

export interface RepositorioDeNegocios {
  buscarPorSubdominio(subdominio: string): Promise<Negocio | null>;
}
