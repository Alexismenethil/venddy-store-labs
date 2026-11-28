'use server';

import { type PreferenciasDeTema, previsualizarTema, type ResultadoDelTema } from '@/lib/api';

export async function previsualizar(preferencias: PreferenciasDeTema): Promise<ResultadoDelTema> {
  return previsualizarTema(preferencias);
}
