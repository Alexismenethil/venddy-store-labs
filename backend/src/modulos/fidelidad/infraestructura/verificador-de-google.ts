import { createPublicKey, type KeyObject, verify } from 'node:crypto';
import type { VerificadorDeIdentidad } from '../aplicacion/puertos';
import { type Identidad, nombreDeIdentidad } from '../dominio/cliente';

const LLAVES_DE_GOOGLE = 'https://www.googleapis.com/oauth2/v3/certs';
const EMISORES = new Set(['accounts.google.com', 'https://accounts.google.com']);
const MARGEN_S = 60;
const ESPERA_ENTRE_DESCARGAS_MS = 60_000;

type Descargar = (url: string) => Promise<Response>;
type Carga = Record<string, unknown>;
type LlavePublicada = { kty?: string; kid?: string; n?: string; e?: string };

function leer(parte: string | undefined): Carga | null {
  try {
    const valor: unknown = JSON.parse(Buffer.from(parte ?? '', 'base64url').toString('utf8'));
    return typeof valor === 'object' && valor !== null ? (valor as Carga) : null;
  } catch {
    return null;
  }
}

export class VerificadorDeGoogle implements VerificadorDeIdentidad {
  readonly proveedor = 'google' as const;
  private llaves = new Map<string, KeyObject>();
  private vigentesHasta = 0;
  private ultimaDescarga = Number.NEGATIVE_INFINITY;

  constructor(
    readonly clienteId: string,
    private readonly descargar: Descargar = (url) => fetch(url),
    private readonly ahora: () => number = Date.now,
  ) {}

  async verificar(credencial: string): Promise<Identidad | null> {
    const [cabecera, cuerpo, firma, ...resto] = credencial.split('.');
    const encabezado = leer(cabecera);
    const carga = leer(cuerpo);
    if (resto.length || !firma || !encabezado || !carga || encabezado.alg !== 'RS256') return null;
    if (typeof encabezado.kid !== 'string') return null;

    const llave = await this.llave(encabezado.kid);
    const firmada = Buffer.from(`${cabecera}.${cuerpo}`);
    if (!llave || !verify('RSA-SHA256', firmada, llave, Buffer.from(firma, 'base64url'))) {
      return null;
    }
    return this.identidad(carga);
  }

  private identidad(carga: Carga): Identidad | null {
    const segundos = this.ahora() / 1000;
    const { iss, aud, exp, nbf, sub, email, email_verified: verificado, name, picture } = carga;
    if (typeof iss !== 'string' || !EMISORES.has(iss) || aud !== this.clienteId) return null;
    if (typeof exp !== 'number' || exp + MARGEN_S < segundos) return null;
    if (typeof nbf === 'number' && nbf - MARGEN_S > segundos) return null;
    if (verificado !== true || typeof sub !== 'string' || typeof email !== 'string') return null;
    const correo = email.toLowerCase();
    return {
      proveedor: 'google',
      sujeto: sub,
      correo,
      nombre: nombreDeIdentidad(name, correo),
      foto:
        typeof picture === 'string' && picture.startsWith('https://')
          ? picture.slice(0, 500)
          : null,
    };
  }

  private async llave(kid: string) {
    const vencidas = this.ahora() >= this.vigentesHasta;
    const desconocida = !this.llaves.has(kid);
    const puedeDescargar = this.ahora() - this.ultimaDescarga >= ESPERA_ENTRE_DESCARGAS_MS;
    if ((vencidas || desconocida) && puedeDescargar) await this.actualizar();
    return this.llaves.get(kid) ?? null;
  }

  private async actualizar() {
    this.ultimaDescarga = this.ahora();
    const respuesta = await this.descargar(LLAVES_DE_GOOGLE).catch(() => null);
    if (!respuesta?.ok) return;
    const { keys = [] } = (await respuesta.json().catch(() => ({}))) as {
      keys?: LlavePublicada[];
    };
    const llaves = new Map<string, KeyObject>();
    for (const llave of keys) {
      const publica = llavePublica(llave);
      if (publica && llave.kid) llaves.set(llave.kid, publica);
    }
    this.llaves = llaves;
    const edad = Number(/max-age=(\d+)/.exec(respuesta.headers.get('cache-control') ?? '')?.[1]);
    this.vigentesHasta = this.ahora() + Math.min(edad || 300, 86_400) * 1000;
  }
}

function llavePublica({ kty, n, e }: LlavePublicada): KeyObject | null {
  if (kty !== 'RSA') return null;
  try {
    return createPublicKey({ key: { kty, n, e }, format: 'jwk' });
  } catch {
    return null;
  }
}
