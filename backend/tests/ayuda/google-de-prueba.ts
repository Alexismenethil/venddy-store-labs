import { generateKeyPairSync, type KeyObject, sign } from 'node:crypto';
import { VerificadorDeGoogle } from '../../src/modulos/fidelidad/infraestructura/verificador-de-google';

export const CLIENTE_DE_GOOGLE = 'venddy-pruebas.apps.googleusercontent.com';

const base64 = (datos: unknown) => Buffer.from(JSON.stringify(datos)).toString('base64url');

export function googleDePrueba() {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = 'llave-de-prueba';
  const llavePublicada = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' };
  const descargas: string[] = [];
  let respuesta = () =>
    new Response(JSON.stringify({ keys: [llavePublicada] }), {
      headers: { 'cache-control': 'public, max-age=3600' },
    });
  const descargar = async (url: string) => {
    descargas.push(url);
    return respuesta();
  };

  function credencial(
    cambios: Record<string, unknown> = {},
    opciones: { kid?: string; alterar?: boolean; llave?: KeyObject; alg?: string } = {},
  ) {
    const ahora = Math.floor(Date.now() / 1000);
    const carga = {
      iss: 'https://accounts.google.com',
      aud: CLIENTE_DE_GOOGLE,
      sub: '109876543210',
      email: 'Valeria.Rios@example.com',
      email_verified: true,
      name: 'Valeria Ríos',
      picture: 'https://lh3.googleusercontent.com/a/valeria',
      iat: ahora,
      exp: ahora + 3600,
      ...cambios,
    };
    const cabecera = base64({ alg: opciones.alg ?? 'RS256', kid: opciones.kid ?? kid, typ: 'JWT' });
    const cuerpo = base64(carga);
    const firma = sign(
      'RSA-SHA256',
      Buffer.from(`${cabecera}.${cuerpo}`),
      opciones.llave ?? privateKey,
    ).toString('base64url');
    return `${cabecera}.${cuerpo}.${opciones.alterar ? `AAAA${firma.slice(4)}` : firma}`;
  }

  return {
    descargas,
    credencial,
    fallarDescargas: () => {
      respuesta = () => new Response('caído', { status: 503 });
    },
    verificador: (ahora?: () => number) =>
      new VerificadorDeGoogle(CLIENTE_DE_GOOGLE, descargar, ahora),
  };
}
