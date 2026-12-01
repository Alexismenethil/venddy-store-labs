import { cache } from 'react';
import { type CartaPublica, consultarCarta, ErrorDeLaApi } from '@/lib/api';
import { esSubdominioDeNegocio } from '@/lib/subdominio';

type Lectura =
  | { estado: 'disponible'; carta: CartaPublica }
  | { estado: 'no-encontrada' }
  | { estado: 'no-disponible' };

export const leerCarta = cache(async (subdominio: string): Promise<Lectura> => {
  if (!esSubdominioDeNegocio(subdominio)) return { estado: 'no-encontrada' };
  try {
    return { estado: 'disponible', carta: await consultarCarta(subdominio) };
  } catch (error) {
    if (error instanceof ErrorDeLaApi && (error.estado === 400 || error.estado === 404)) {
      return { estado: 'no-encontrada' };
    }
    return { estado: 'no-disponible' };
  }
});
