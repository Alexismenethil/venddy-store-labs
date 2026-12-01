import { createHash, randomBytes } from 'node:crypto';
import type { GeneradorDeTokens, Resumidor } from '../aplicacion/credenciales';

export class ResumidorSha256 implements Resumidor {
  resumir(texto: string): string {
    return createHash('sha256').update(texto).digest('hex');
  }
}

export class GeneradorDeTokensAleatorios implements GeneradorDeTokens {
  generar(): string {
    return randomBytes(32).toString('base64url');
  }
}
