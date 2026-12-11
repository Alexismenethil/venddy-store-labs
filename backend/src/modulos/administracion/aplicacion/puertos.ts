import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { Rol } from '../dominio/acceso';

export interface Persona {
  id: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
  bloqueadoHasta: Date | null;
}

export interface Credencial extends Persona {
  pinResumen: string;
}

export interface CambioDePersona {
  nombre?: string;
  rol?: Rol;
  activo?: boolean;
}

export interface RepositorioDePersonal {
  listar(tx: Transaccion, soloActivos?: boolean): Promise<Persona[]>;
  credencial(tx: Transaccion, id: string, bloquear?: boolean): Promise<Credencial | null>;
  registrarFallo(tx: Transaccion, id: string): Promise<void>;
  reiniciarIntentos(tx: Transaccion, id: string): Promise<void>;
  crear(
    tx: Transaccion,
    datos: { negocioId: string; nombre: string; rol: Rol; pinResumen: string },
  ): Promise<Persona>;
  cambiar(tx: Transaccion, id: string, cambio: CambioDePersona): Promise<Persona>;
  bloquearAdministradores(tx: Transaccion): Promise<number>;
  restablecerPin(tx: Transaccion, id: string, pinResumen: string): Promise<void>;
}

export interface SesionVigente {
  id: string;
  venceEn: Date;
  persona: Pick<Persona, 'id' | 'nombre' | 'rol'>;
}

export interface RepositorioDeSesiones {
  crear(
    tx: Transaccion,
    negocioId: string,
    personalId: string,
    tokenResumen: string,
    venceEn: Date,
  ): Promise<void>;
  buscar(tx: Transaccion, tokenResumen: string): Promise<SesionVigente | null>;
  revocar(tx: Transaccion, id: string): Promise<void>;
  revocarDePersona(tx: Transaccion, personalId: string): Promise<void>;
  revocarDelNegocio(tx: Transaccion, negocioId: string): Promise<void>;
}

export interface ResumidorDePin {
  resumir(pin: string): Promise<string>;
  coincide(pin: string, resumen?: string): Promise<boolean>;
}
