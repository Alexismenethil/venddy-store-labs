import sharp, { type ResizeOptions } from 'sharp';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { TipoDeFoto } from '../aplicacion/administracion-del-catalogo';
import type { ProcesadorDeFotos } from '../aplicacion/guardar-foto';

const LIMITE_DE_PIXELES = 40_000_000;
const FORMATOS = new Set(['jpeg', 'png', 'webp']);
const MEDIDAS: Record<TipoDeFoto, ResizeOptions> = {
  producto: { width: 1200, height: 1500, fit: 'cover' },
  sabor: { width: 480, height: 480, fit: 'cover' },
  fondo: { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true },
};

function fotoNoValida() {
  return new ErrorDeDominio(
    'regla-incumplida',
    'foto-no-valida',
    'Usa una imagen JPEG, PNG o WebP de hasta 40 megapíxeles.',
  );
}

export class ProcesadorDeFotosSharp implements ProcesadorDeFotos {
  private activos = 0;
  private readonly espera: (() => void)[] = [];

  constructor() {
    sharp.cache(false);
    sharp.concurrency(1);
  }

  async convertir(tipo: TipoDeFoto, bytes: Buffer): Promise<Buffer> {
    if (this.activos < 2) this.activos++;
    else await new Promise<void>((resolver) => this.espera.push(resolver));
    try {
      const foto = sharp(bytes, { limitInputPixels: LIMITE_DE_PIXELES, failOn: 'warning' });
      const meta = await foto.metadata();
      if (
        !FORMATOS.has(meta.format) ||
        meta.width * meta.height > LIMITE_DE_PIXELES ||
        (meta.pages ?? 1) > 1
      )
        throw fotoNoValida();
      return await foto.rotate().resize(MEDIDAS[tipo]).webp({ quality: 80 }).toBuffer();
    } catch {
      throw fotoNoValida();
    } finally {
      const siguiente = this.espera.shift();
      if (siguiente) siguiente();
      else this.activos--;
    }
  }
}
