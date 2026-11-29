import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { ResumidorDePin } from '../aplicacion/puertos';

const SAL_FICTICIA = Buffer.from('venddy-acceso-qa');
const RESUMEN_FICTICIO = Buffer.alloc(32);
const MAX_MEMORIA = 64 * 1024 * 1024;

function derivar(pin: string, sal: Buffer, N: number, r = 8, p = 1): Promise<Buffer> {
  return new Promise((resolver, rechazar) => {
    scrypt(pin, sal, 32, { N, r, p, maxmem: MAX_MEMORIA }, (error, llave) => {
      if (error) rechazar(error);
      else resolver(llave);
    });
  });
}

export class ResumidorDePinScrypt implements ResumidorDePin {
  constructor(private readonly costo = 16_384) {}

  async resumir(pin: string): Promise<string> {
    const sal = randomBytes(16);
    const llave = await derivar(pin, sal, this.costo);
    return `scrypt$${this.costo}$8$1$${sal.toString('base64url')}$${llave.toString('base64url')}`;
  }

  async coincide(pin: string, resumen?: string): Promise<boolean> {
    const [, n, r, p, sal, llave] =
      /^scrypt\$(\d{1,6})\$(\d{1,2})\$(\d{1,2})\$([\w-]{22})\$([\w-]{43})$/.exec(resumen ?? '') ??
      [];
    const [N, bloque, paralelo] = [Number(n), Number(r), Number(p)];
    const costoValido =
      N >= 1024 &&
      (N & (N - 1)) === 0 &&
      bloque >= 1 &&
      paralelo >= 1 &&
      paralelo <= 4 &&
      128 * N * bloque <= MAX_MEMORIA / 2;
    if (sal && llave && costoValido) {
      return timingSafeEqual(
        await derivar(pin, Buffer.from(sal, 'base64url'), N, bloque, paralelo),
        Buffer.from(llave, 'base64url'),
      );
    }
    timingSafeEqual(await derivar(pin, SAL_FICTICIA, this.costo), RESUMEN_FICTICIO);
    return false;
  }
}
