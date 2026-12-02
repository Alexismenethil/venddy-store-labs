import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { Identidad, Proveedor } from '../dominio/cliente';

export interface VerificadorDeIdentidad {
  readonly proveedor: Proveedor;
  readonly clienteId?: string;
  verificar(credencial: string): Promise<Identidad | null>;
}

export interface BuscadorDeNegocio {
  ejecutar(subdominio: string): Promise<{ id: string } | null>;
}

export interface ClienteDeLaCuenta {
  id: string;
  nombre: string;
  correo: string;
  foto: string | null;
}

export interface FichaDeCliente extends ClienteDeLaCuenta {
  registradoEn: string;
  ultimoIngresoEn: string;
}

export interface PaginaPedida {
  numero: number;
  tamano: number;
}

export interface RepositorioDeClientes {
  guardar(tx: Transaccion, negocioId: string, identidad: Identidad): Promise<ClienteDeLaCuenta>;
  listar(
    tx: Transaccion,
    buscar: string | undefined,
    pagina: PaginaPedida,
  ): Promise<{ fichas: FichaDeCliente[]; total: number }>;
  fichas(tx: Transaccion, ids: readonly string[]): Promise<FichaDeCliente[]>;
  contar(tx: Transaccion, nuevosDesde: Date): Promise<{ total: number; nuevos: number }>;
}

export interface SesionDeClienteVigente {
  id: string;
  venceEn: Date;
  cliente: ClienteDeLaCuenta;
}

export interface RepositorioDeSesionesDeCliente {
  crear(
    tx: Transaccion,
    negocioId: string,
    clienteId: string,
    tokenResumen: string,
    venceEn: Date,
  ): Promise<void>;
  buscar(tx: Transaccion, tokenResumen: string): Promise<SesionDeClienteVigente | null>;
  revocar(tx: Transaccion, id: string): Promise<void>;
}
