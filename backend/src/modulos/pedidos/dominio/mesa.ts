import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export interface Mesa {
  id: string;
  nombre: string;
}

export function mesaNoValida() {
  return new ErrorDeDominio(
    'no-autenticado',
    'mesa-no-valida',
    'Escanea el código QR vigente de la mesa.',
  );
}
