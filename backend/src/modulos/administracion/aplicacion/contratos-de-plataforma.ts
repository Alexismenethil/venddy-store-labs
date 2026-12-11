import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { validarPin } from '../dominio/acceso';
import type { RepositorioDePersonal, ResumidorDePin } from './puertos';

export interface AdministradorPreparado {
  nombre: string;
  pinResumen: string;
}

export interface AltaDelAdministrador {
  preparar(datos: { nombre: string; pin: string }): Promise<AdministradorPreparado>;
  registrar(
    tx: Transaccion,
    negocioId: string,
    preparado: AdministradorPreparado,
  ): Promise<{ id: string; nombre: string; rol: 'administrador' }>;
}

export interface RevocacionDelPersonal {
  revocarTodas(tx: Transaccion, negocioId: string): Promise<void>;
}

export function crearAltaDelAdministrador(
  personal: Pick<RepositorioDePersonal, 'crear'>,
  resumidor: Pick<ResumidorDePin, 'resumir'>,
): AltaDelAdministrador {
  return {
    async preparar({ nombre, pin }) {
      validarPin(pin);
      return { nombre: nombre.trim(), pinResumen: await resumidor.resumir(pin) };
    },
    async registrar(tx, negocioId, preparado) {
      const rol = 'administrador';
      const { id, nombre } = await personal.crear(tx, { negocioId, rol, ...preparado });
      return { id, nombre, rol };
    },
  };
}
