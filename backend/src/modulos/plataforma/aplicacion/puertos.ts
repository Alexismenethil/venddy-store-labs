export interface Operador {
  correo: string;
  nombre: string;
}

export interface VerificadorDeOperador {
  readonly proveedor: 'local' | 'google';
  readonly clienteId?: string;
  verificar(credencial: string): Promise<Operador | null>;
}

export interface SesionDeOperador {
  id: string;
  operador: Operador;
  venceEn: Date;
}

export interface RepositorioDeSesionesDeOperador {
  crear(operador: Operador, tokenResumen: string, venceEn: Date): Promise<void>;
  buscarVigente(tokenResumen: string): Promise<SesionDeOperador | null>;
  revocar(id: string): Promise<void>;
}
