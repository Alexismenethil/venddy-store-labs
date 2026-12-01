import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import type { Logger } from 'pino';
import request from 'supertest';
import type { DependenciasDeApp } from '../../src/app';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import type { Rol } from '../../src/modulos/administracion';
import { ResumidorDePinScrypt } from '../../src/modulos/administracion/infraestructura/resumidor-de-pin.scrypt';
import { crearAppDePrueba } from './app-de-prueba';
import {
  crearPoolAplicacion,
  crearPoolPropietario,
  eliminarNegocios,
  enContexto,
} from './negocios-de-prueba';
import { negocioParaPedidos } from './pedidos-de-prueba';

const PIN = '384726';

export function entornoDePersonal(cambios: Partial<DependenciasDeApp> = {}) {
  let propietario: Pool;
  let aplicacion: Pool;
  let prisma: ReturnType<typeof crearClientePrisma>;
  const negocios: string[] = [];
  let resumen: string;
  beforeAll(async () => {
    propietario = crearPoolPropietario();
    aplicacion = crearPoolAplicacion();
    prisma = crearClientePrisma(aplicacion);
    resumen = await new ResumidorDePinScrypt().resumir(PIN);
  });
  afterAll(async () => {
    await eliminarNegocios(propietario, negocios);
    await Promise.all([propietario.end(), aplicacion.end()]);
  });
  async function crear(bitacora?: Logger) {
    const datos = await negocioParaPedidos(propietario, 'negocio-personal');
    negocios.push(datos.negocioId);
    const crearPersona = async (nombre: string, rol: Rol, activo = true) => {
      const id = randomUUID();
      await enContexto(propietario, datos.negocioId, (db) =>
        db.query(
          'insert into personal (id, negocio_id, nombre, rol, activo, pin_resumen) values ($1,$2,$3,$4,$5,$6)',
          [id, datos.negocioId, nombre, rol, activo, resumen],
        ),
      );
      return id;
    };
    const ana = await crearPersona('Ana', 'administrador');
    const luis = await crearPersona('Luis', 'caja');
    const rosa = await crearPersona('Rosa', 'preparacion', false);
    const app = crearAppDePrueba({ prisma, ...(bitacora ? { bitacora } : {}), ...cambios });
    const cliente = request(app);
    function ingresar(personalId = ana, pin = PIN) {
      return cliente.post(`${datos.ruta}/sesiones`).send({ personalId, pin });
    }
    async function token(id = ana) {
      const respuesta = await ingresar(id);
      expect(respuesta.status).toBe(201);
      return respuesta.body.token as string;
    }
    function autorizar(
      metodo: 'get' | 'post' | 'patch' | 'put' | 'delete',
      ruta: string,
      token?: string,
    ) {
      const peticion = cliente[metodo](`${datos.ruta}${ruta}`);
      return token === undefined ? peticion : peticion.set('Authorization', `Bearer ${token}`);
    }
    return {
      ...datos,
      propietario,
      cliente,
      app,
      ana,
      luis,
      rosa,
      pin: PIN,
      crearPersona,
      ingresar,
      token,
      autorizar,
    };
  }
  return { crear };
}
