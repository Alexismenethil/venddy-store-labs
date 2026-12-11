import { createHash } from 'node:crypto';
import type { Pool } from 'pg';
import request from 'supertest';
import type { DependenciasDeApp } from '../../src/app';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import { crearAppDePrueba } from './app-de-prueba';
import { crearPoolAplicacion, crearPoolPropietario } from './negocios-de-prueba';

export const PLATAFORMA = '/api/v1/plataforma';
export const LUCIA = { correo: 'lucia@venddy.test', nombre: 'Lucía Paredes' };
export const resumenDeToken = (token: string) => createHash('sha256').update(token).digest('hex');

const credencialLocal = `local.${Buffer.from(JSON.stringify(LUCIA)).toString('base64url')}`;

export function entornoDePlataforma() {
  let propietario: Pool;
  let aplicacion: Pool;
  let prisma: ReturnType<typeof crearClientePrisma>;
  const resumenes = new Set<string>();

  beforeAll(() => {
    propietario = crearPoolPropietario();
    aplicacion = crearPoolAplicacion();
    prisma = crearClientePrisma(aplicacion);
  });

  afterAll(async () => {
    await propietario.query(
      'delete from sesiones_de_operador where token_resumen = any($1::char(64)[])',
      [[...resumenes]],
    );
    await Promise.all([propietario.end(), aplicacion.end()]);
  });

  function cliente(cambios: Partial<DependenciasDeApp> = {}) {
    return request(crearAppDePrueba({ prisma, ...cambios }));
  }

  async function ingresar(api: ReturnType<typeof cliente>, credencial = credencialLocal) {
    const respuesta = await api.post(`${PLATAFORMA}/sesion`).send({ credencial });
    if (typeof respuesta.body.token === 'string') {
      resumenes.add(resumenDeToken(respuesta.body.token));
    }
    return respuesta;
  }

  return { cliente, ingresar, propietario: () => propietario };
}
