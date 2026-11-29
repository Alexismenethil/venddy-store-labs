import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { FirmaDeSeguimiento, Resumidor } from '../aplicacion/puertos';

export class ResumidorSha256 implements Resumidor {
  resumir(texto: string): string {
    return createHash('sha256').update(texto).digest('hex');
  }
}

export class FirmaDeSeguimientoHmac implements FirmaDeSeguimiento {
  constructor(private readonly secreto: string) {}

  firmar(negocioId: string, pedidoId: string): string {
    return createHmac('sha256', this.secreto)
      .update(`${negocioId}:${pedidoId}`)
      .digest('base64url');
  }

  verificar(negocioId: string, pedidoId: string, clave: string): boolean {
    if (!/^[A-Za-z0-9_-]{43}$/.test(clave)) return false;
    return timingSafeEqual(Buffer.from(this.firmar(negocioId, pedidoId)), Buffer.from(clave));
  }
}
