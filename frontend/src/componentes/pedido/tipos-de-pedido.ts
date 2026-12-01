import type { LineaSolicitada } from '@/lib/api';

export interface LineaDeLaPestana {
  id: string;
  producto: string;
  tamano: string;
  foto: string | null;
  opciones: string[];
  precioUnitarioCentimos: number;
  solicitud: LineaSolicitada;
}

export const MAXIMO_POR_LINEA = 20;
