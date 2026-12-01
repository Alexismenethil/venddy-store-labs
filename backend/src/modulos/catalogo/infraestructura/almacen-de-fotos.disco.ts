import { randomUUIDv7 } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { TipoDeFoto } from '../aplicacion/administracion-del-catalogo';
import type { AlmacenDeFotos } from '../aplicacion/guardar-foto';

const UUID = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
export const RUTA_DE_FOTO = new RegExp(
  `^/negocios/${UUID}/(?:producto|sabor|fondo)/${UUID}\\.webp$`,
);

export class AlmacenDeFotosEnDisco implements AlmacenDeFotos {
  constructor(
    private readonly directorio: string,
    private readonly url: string,
  ) {}

  async guardar(negocioId: string, tipo: TipoDeFoto, bytes: Buffer) {
    const clave = `negocios/${negocioId}/${tipo}/${randomUUIDv7()}.webp`;
    if (!RUTA_DE_FOTO.test(`/${clave}`))
      throw new Error('La foto debe pertenecer a un negocio válido.');
    const carpeta = resolve(this.directorio, 'negocios', negocioId, tipo);
    const destino = resolve(this.directorio, clave);
    const temporal = join(carpeta, `.${randomUUIDv7()}.tmp`);
    await mkdir(carpeta, { recursive: true });
    try {
      await writeFile(temporal, bytes, { flag: 'wx' });
      await rename(temporal, destino);
    } catch (error) {
      await rm(temporal, { force: true });
      throw error;
    }
    return `${this.url.replace(/\/$/, '')}/${clave}`;
  }
}
