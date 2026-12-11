import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { TipoDeNegocio } from '../../../compartido/dominio/tipo-de-negocio';
import type { CartaPropuesta } from '../dominio/alta-de-negocio';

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

export type AmbitoDeAlta = { tipo: 'operador' | 'alta'; correo: string };

export interface CupoDeIa {
  usadas: number;
  limite: number;
  quedan: number;
}

export interface PropuestaDeNegocio extends CartaPropuesta {
  nombre: string;
  subdominio: string;
  tipo: TipoDeNegocio;
  paleta: string;
}

export interface AsistenteDeAltas {
  estado(ambito: AmbitoDeAlta): Promise<{ disponible: boolean; cupo: CupoDeIa }>;
  proponerNegocio(
    ambito: AmbitoDeAlta,
    descripcion: string,
  ): Promise<{ resultado: PropuestaDeNegocio; cupo: CupoDeIa }>;
}

export interface CartaInicial {
  crear(tx: Transaccion, negocioId: string, carta: CartaPropuesta): Promise<void>;
}

export interface AvisoDeAltas {
  avisar(alta: { nombre: string; subdominio: string; correo: string }): Promise<void>;
}
