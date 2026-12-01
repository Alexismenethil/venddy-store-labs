import type { VerificadorDeIdentidad } from '../aplicacion/puertos';
import { type Identidad, nombreDeIdentidad } from '../dominio/cliente';

const CORREO_DE_PRUEBA = /^[^@\s]+@[^@\s]+\.test$/;

export class VerificadorLocal implements VerificadorDeIdentidad {
  readonly proveedor = 'local' as const;

  async verificar(credencial: string): Promise<Identidad | null> {
    const datos = /^local\.([A-Za-z0-9_-]+)$/.exec(credencial)?.[1];
    if (!datos) return null;
    let carga: { correo?: unknown; nombre?: unknown };
    try {
      carga = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));
    } catch {
      return null;
    }
    const correo = typeof carga?.correo === 'string' ? carga.correo.trim().toLowerCase() : '';
    if (correo.length > 254 || !CORREO_DE_PRUEBA.test(correo)) return null;
    return {
      proveedor: 'local',
      sujeto: `local:${correo}`,
      correo,
      nombre: nombreDeIdentidad(carga.nombre, correo),
      foto: null,
    };
  }
}
