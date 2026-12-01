import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import type { Pool } from 'pg';
import request from 'supertest';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import {
  crearPoolAplicacion,
  crearPoolPropietario,
  eliminarNegocios,
} from '../ayuda/negocios-de-prueba';
import { negocioParaPedidos } from '../ayuda/pedidos-de-prueba';

let pool: Pool;
let aplicacion: Pool;
let api: Express;
let negocio: Awaited<ReturnType<typeof negocioParaPedidos>>;
const ids: string[] = [];

beforeAll(() => {
  pool = crearPoolPropietario();
  aplicacion = crearPoolAplicacion();
  api = crearAppDePrueba({ prisma: crearClientePrisma(aplicacion) });
});
beforeEach(async () => {
  negocio = await negocioParaPedidos(pool, 'comandas');
  ids.push(negocio.negocioId);
  await pool.query(
    "insert into estaciones (negocio_id, nombre, orden) values ($1, 'Cocina', 0), ($1, 'Barra', 1) on conflict do nothing",
    [negocio.negocioId],
  );
  const { rows } = await pool.query<{ id: string }>(
    "insert into secciones (negocio_id, nombre) values ($1, 'Barra') returning id",
    [negocio.negocioId],
  );
  const seccion = rows[0]?.id;
  await pool.query("update productos set seccion_id = $2, foto = '/torta.webp' where id = $1", [
    negocio.torta,
    seccion,
  ]);
  await pool.query(
    "insert into secciones_en_estacion (negocio_id, seccion_id, estacion_id) select negocio_id, $2, id from estaciones where negocio_id = $1 and nombre = 'Barra'",
    [negocio.negocioId, seccion],
  );
});
afterAll(async () => {
  await eliminarNegocios(pool, ids);
  await Promise.all([pool.end(), aplicacion.end()]);
});

function registrar(lineas = [negocio.lineaCopa, negocio.lineaTorta], clave = randomUUID()) {
  return request(api)
    .post(`${negocio.ruta}/pedidos`)
    .set('Authorization', `Bearer ${negocio.mesa.token}`)
    .set('Idempotency-Key', clave)
    .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas });
}

async function comandas() {
  const { rows } = await pool.query(
    'select e.nombre, c.estado, l.producto, l.foto from comandas c join estaciones e on e.id = c.estacion_id join lineas_de_pedido l on l.pedido_id = c.pedido_id and l.estacion_id = e.id where c.negocio_id = $1 order by e.orden',
    [negocio.negocioId],
  );
  return rows;
}

test('Pedido repartido entre dos estaciones', async () => {
  expect((await registrar()).status).toBe(201);
  expect(await comandas()).toEqual([
    { nombre: 'Cocina', estado: 'pendiente', producto: 'Copa Oreo', foto: null },
    { nombre: 'Barra', estado: 'pendiente', producto: 'Torta de chocolate', foto: '/torta.webp' },
  ]);
});

test('Reintento sin comandas repetidas', async () => {
  const clave = randomUUID();
  expect((await registrar(undefined, clave)).status).toBe(201);
  expect((await registrar(undefined, clave)).status).toBe(200);
  expect(await comandas()).toHaveLength(2);
});

test('Pedido rechazado sin comandas', async () => {
  expect((await registrar([{ ...negocio.lineaTorta, cantidad: 20 }])).status).toBe(422);
  expect(await comandas()).toEqual([]);
});

test('Sección sin estación', async () => {
  expect((await registrar([negocio.lineaCopa])).status).toBe(201);
  expect(await comandas()).toMatchObject([{ nombre: 'Cocina', producto: 'Copa Oreo' }]);
});
