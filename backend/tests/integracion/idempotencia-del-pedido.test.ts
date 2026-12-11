import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import request from 'supertest';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import { ConsultaDeOfertaPrisma } from '../../src/modulos/catalogo/infraestructura/consulta-de-oferta.prisma';
import { ConsultaDeSeccionesPrisma } from '../../src/modulos/catalogo/infraestructura/consulta-de-secciones.prisma';
import { ReservaDeExistenciasPrisma } from '../../src/modulos/inventario/infraestructura/reserva-de-existencias.prisma';
import { crearModuloPedidos } from '../../src/modulos/pedidos/pedidos.modulo';
import { BuscarNegocioPorSubdominioCasoUso } from '../../src/modulos/plataforma';
import { RepositorioDeNegociosPrisma } from '../../src/modulos/plataforma/infraestructura/repositorio-de-negocios.prisma';
import { bitacoraSilenciosa, capturarBitacora, crearAppDePrueba } from '../ayuda/app-de-prueba';
import {
  crearPoolAplicacion,
  crearPoolPropietario,
  eliminarNegocios,
} from '../ayuda/negocios-de-prueba';
import { negocioParaPedidos } from '../ayuda/pedidos-de-prueba';

let propietario: Pool;
let aplicacion: Pool;
let negocio: Awaited<ReturnType<typeof negocioParaPedidos>>;
const ids: string[] = [];
const secreto = 'secreto-ficticio-para-pruebas-solamente';

beforeAll(() => {
  propietario = crearPoolPropietario();
  aplicacion = crearPoolAplicacion();
});
beforeEach(async () => {
  negocio = await negocioParaPedidos(propietario);
  ids.push(negocio.negocioId);
});
afterAll(async () => {
  await eliminarNegocios(propietario, ids);
  await Promise.all([propietario.end(), aplicacion.end()]);
});

const crearApi = (opciones: Parameters<typeof crearAppDePrueba>[0] = {}) =>
  crearAppDePrueba({ prisma: crearClientePrisma(aplicacion), ...opciones });

function enviar(app: ReturnType<typeof crearApi>, clave: string, datos = negocio, cantidad = 1) {
  return request(app)
    .post(`${datos.ruta}/pedidos`)
    .set('Authorization', `Bearer ${datos.mesa.token}`)
    .set('Idempotency-Key', clave)
    .send({
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [{ ...datos.lineaTorta, cantidad }],
    });
}

async function resultadoEnSql() {
  const { rows } = await propietario.query(
    `
    select (select count(*)::int from pedidos where negocio_id = $1) pedidos,
           (select count(*)::int from reservas where negocio_id = $1) reservas,
           (select count(*)::int from movimientos_de_existencia where negocio_id = $1) movimientos,
           (select count(*)::int from claves_de_idempotencia where negocio_id = $1 and pedido_id is null) huerfanas,
           (select cantidad from existencias where producto_id = $2) stock
  `,
    [negocio.negocioId, negocio.torta],
  );
  return rows[0];
}

test('Reintento con la misma clave', async () => {
  const app = crearApi();
  const clave = randomUUID();
  const primero = await enviar(app, clave);
  const segundo = await enviar(app, clave);
  expect([primero.status, segundo.status]).toEqual([201, 200]);
  expect(primero.body).toEqual(segundo.body);
  expect(await resultadoEnSql()).toEqual({
    pedidos: 1,
    reservas: 1,
    movimientos: 1,
    huerfanas: 0,
    stock: 11,
  });
});

test('Misma clave con otro contenido', async () => {
  const app = crearApi();
  const clave = randomUUID();
  expect((await enviar(app, clave)).status).toBe(201);
  const res = await enviar(app, clave, negocio, 2);
  expect(res.status).toBe(409);
  expect(res.body.codigo).toBe('clave-de-idempotencia-reutilizada');
  expect(await resultadoEnSql()).toMatchObject({ pedidos: 1, stock: 11 });
});

test('Clave de otro negocio', async () => {
  const app = crearApi();
  const otro = await negocioParaPedidos(propietario, 'cafe-pedido');
  ids.push(otro.negocioId);
  const clave = randomUUID();
  const a = await enviar(app, clave);
  const b = await enviar(app, clave, otro);
  expect([a.status, b.status]).toEqual([201, 201]);
  expect(b.body.id).not.toBe(a.body.id);
});

test('Clave vencida', async () => {
  const app = crearApi();
  const clave = randomUUID();
  const a = await enviar(app, clave);
  await propietario.query(
    "update claves_de_idempotencia set vence_en = now() - interval '1 hour' where negocio_id = $1 and clave = $2",
    [negocio.negocioId, clave],
  );
  const b = await enviar(app, clave);
  expect([a.status, b.status]).toEqual([201, 201]);
  expect(a.body.id).not.toBe(b.body.id);
});

test('Pedido sin clave', async () => {
  const app = crearApi();
  for (const clave of [undefined, 'mal']) {
    const req = request(app)
      .post(`${negocio.ruta}/pedidos`)
      .set('Authorization', `Bearer ${negocio.mesa.token}`)
      .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas: [negocio.lineaTorta] });
    const res = await (clave === undefined ? req : req.set('Idempotency-Key', clave));
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('solicitud-invalida');
  }
});

test('Mil reintentos concurrentes', async () => {
  const prisma = crearClientePrisma(aplicacion);
  const { registrarPedido } = crearModuloPedidos({
    prisma,
    negocios: new BuscarNegocioPorSubdominioCasoUso(new RepositorioDeNegociosPrisma(prisma)),
    oferta: new ConsultaDeOfertaPrisma(),
    secciones: new ConsultaDeSeccionesPrisma(),
    existencias: new ReservaDeExistenciasPrisma(),
    bitacora: bitacoraSilenciosa(),
    secretoDeSeguimiento: secreto,
    pedidosPorMinutoPorMesa: 10,
  });
  const entrada = {
    clave: randomUUID(),
    subdominio: negocio.subdominio,
    resumenDeMesa: createHash('sha256').update(negocio.mesa.token).digest('hex'),
    cliente: { nombre: 'Valeria' },
    consumo: 'mesa' as const,
    lineas: [negocio.lineaTorta],
  };
  const pedidos = new Set<string>();
  let nuevos = 0;
  for (let grupo = 0; grupo < 20; grupo++) {
    const respuestas = await Promise.all(
      Array.from({ length: 50 }, () => registrarPedido.ejecutar(entrada)),
    );
    for (const { nuevo, pedido } of respuestas) {
      pedidos.add(pedido.id);
      if (nuevo) nuevos++;
    }
  }
  expect(pedidos.size).toBe(1);
  expect(nuevos).toBe(1);
  expect(await resultadoEnSql()).toEqual({
    pedidos: 1,
    reservas: 1,
    movimientos: 1,
    huerfanas: 0,
    stock: 11,
  });
}, 60_000);

test('Última unidad disputada', async () => {
  await propietario.query('update existencias set cantidad = 1 where producto_id = $1', [
    negocio.torta,
  ]);
  const app = crearApi();
  const respuestas = await Promise.all([
    enviar(app, randomUUID()),
    enviar(app, randomUUID(), { ...negocio, mesa: negocio.segundaMesa }),
  ]);
  expect(respuestas.map((r) => r.status).sort()).toEqual([201, 422]);
  expect(respuestas.find((r) => r.status === 422)?.body.lineas).toEqual([
    { indice: 0, motivo: 'stock-insuficiente' },
  ]);
  expect(await resultadoEnSql()).toEqual({
    pedidos: 1,
    reservas: 1,
    movimientos: 1,
    huerfanas: 0,
    stock: 0,
  });
});

test('Límite de pedidos de una mesa', async () => {
  const { bitacora, lineas } = capturarBitacora();
  const app = crearApi({
    bitacora,
    configuracion: {
      origenWeb: 'http://localhost:3000',
      limitePorMinuto: 600,
      proxiesConfiables: 0,
      cartaTtlMs: 0,
      secretoDeSeguimiento: secreto,
      pedidosPorMinutoPorMesa: 2,
    },
  });
  const claves = Array.from({ length: 3 }, randomUUID);
  const respuestas = [];
  for (const clave of claves) respuestas.push(await enviar(app, clave));
  expect(respuestas.map((r) => r.status)).toEqual([201, 201, 429]);
  expect(respuestas[2]?.headers['retry-after']).toBeDefined();
  expect(respuestas[2]?.body.codigo).toBe('demasiados-pedidos');
  expect(lineas.join('')).not.toContain(negocio.mesa.token);
  for (const clave of claves) expect(lineas.join('')).not.toContain(clave);
});

test('Aviso fallido sin perder el pedido', async () => {
  let estadoAlAvisar: Awaited<ReturnType<typeof resultadoEnSql>>;
  const emitir = jest.fn(async () => {
    estadoAlAvisar = await resultadoEnSql();
    throw new Error('Canal caído');
  });
  const app = crearApi({
    notificadorDePedidos: { pedidoRegistrado: emitir, comandasActualizadas: async () => {} },
  });
  expect((await enviar(app, randomUUID())).status).toBe(201);
  expect(emitir).toHaveBeenCalledTimes(1);
  expect(estadoAlAvisar).toMatchObject({ pedidos: 1, reservas: 1 });
});

test('Sin aviso para un pedido rechazado', async () => {
  const emitir = jest.fn(async () => {});
  const app = crearApi({
    notificadorDePedidos: { pedidoRegistrado: emitir, comandasActualizadas: async () => {} },
  });
  expect((await enviar(app, randomUUID(), negocio, 13)).status).toBe(422);
  expect(emitir).not.toHaveBeenCalled();
});
