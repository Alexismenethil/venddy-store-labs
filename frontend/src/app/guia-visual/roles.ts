import type { ColoresDelTema } from '@/lib/api';

export const NOMBRES_DE_ROL: Record<keyof ColoresDelTema, string> = {
  fondo: 'Fondo',
  superficie: 'Superficie',
  tinta: 'Tinta',
  tintaSuave: 'Tinta suave',
  linea: 'Línea',
  marca: 'Marca',
  sobreMarca: 'Texto sobre la marca',
  marcaTexto: 'Marca como texto',
  acento: 'Acento',
  sobreAcento: 'Texto sobre el acento',
};
