import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { TipoDeNegocio } from '../../../compartido/dominio/tipo-de-negocio';
import { esSubdominioReservado, esSubdominioValido } from './subdominio';

export interface AltaDeNegocio {
  nombre: string;
  subdominio: string;
  tipo: TipoDeNegocio;
  administrador: { nombre: string; pin: string };
}

export interface CartaPropuesta {
  paleta?: string;
  secciones: {
    nombre: string;
    productos: {
      nombre: string;
      descripcion?: string;
      tamanos: { nombre: string; precioCentimos: number }[];
    }[];
  }[];
}

export type AltaConCarta = AltaDeNegocio & { carta?: CartaPropuesta };

export function validarAltaDeNegocio(
  alta: Omit<AltaDeNegocio, 'tipo'> & { tipo: string },
): AltaDeNegocio {
  const { subdominio, tipo } = alta;
  const nombre = alta.nombre.trim();
  if (esSubdominioReservado(subdominio)) {
    throw new ErrorDeDominio(
      'regla-incumplida',
      'subdominio-reservado',
      'El subdominio está reservado.',
    );
  }
  if (
    nombre.length < 2 ||
    nombre.length > 80 ||
    !esSubdominioValido(subdominio) ||
    (tipo !== 'cafeteria' && tipo !== 'restaurante')
  ) {
    throw new ErrorDeDominio(
      'regla-incumplida',
      'solicitud-invalida',
      'Revisa los datos del negocio.',
    );
  }
  return { ...alta, nombre, tipo };
}
