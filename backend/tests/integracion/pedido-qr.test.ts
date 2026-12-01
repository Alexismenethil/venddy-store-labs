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

let duenio: Pool;
let appPool: Pool;
let app: Express;
let negocio: Awaited<ReturnType<typeof negocioParaPedidos>>;
const ids: string[] = [];

beforeAll(() => {
  duenio = crearPoolPropietario();
  appPool = crearPoolAplicacion();
});
beforeEach(async () => {
  negocio = await negocioParaPedidos(duenio);
  ids.push(negocio.negocioId);
  app = crearAppDePrueba({ prisma: crearClientePrisma(appPool) });
});
afterAll(async () => {
  await eliminarNegocios(duenio, ids);
  await Promise.all([duenio.end(), appPool.end()]);
});

const QUIEN = { cliente: { nombre: 'Valeria' }, consumo: 'mesa' };

function enviar(lineas = [negocio.lineaCopa], clave = randomUUID(), token = negocio.mesa.token) {
  return request(app)
    .post(`${negocio.ruta}/pedidos`)
    .set('Authorization', `Bearer ${token}`)
    .set('Idempotency-Key', clave)
    .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas });
}

async function existencias() {
  return (
    await duenio.query<{ cantidad: number }>(
      'select cantidad from existencias where negocio_id = $1 order by cantidad',
      [negocio.negocioId],
    )
  ).rows.map(({ cantidad }) => cantidad);
}

async function cantidadDePedidos() {
  return (await duenio.query('select id from pedidos where negocio_id = $1', [negocio.negocioId]))
    .rowCount;
}

test('Mesa reconocida', async () => {
  const res = await request(app)
    .get(`${negocio.ruta}/mesa`)
    .set('Authorization', `Bearer ${negocio.mesa.token}`);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ nombre: 'Mesa 4' });
});

test('Token de mesa no válido', async () => {
  const ajeno = await negocioParaPedidos(duenio, 'otra-mesa');
  ids.push(ajeno.negocioId);
  await duenio.query('update mesas set token_resumen = $2 where id = $1', [
    negocio.mesa.id,
    '0'.repeat(64),
  ]);
  for (const token of [negocio.mesa.token, ajeno.mesa.token]) {
    const mesa = await request(app)
      .get(`${negocio.ruta}/mesa`)
      .set('Authorization', `Bearer ${token}`);
    const pedido = await enviar([negocio.lineaCopa], randomUUID(), token);
    expect(mesa.status).toBe(401);
    expect(pedido.status).toBe(401);
    expect(pedido.body.codigo).toBe('mesa-no-valida');
    expect(mesa.body.codigo).toBe(pedido.body.codigo);
  }
  expect(await cantidadDePedidos()).toBe(0);
});

test('Pedido registrado', async () => {
  const res = await enviar();
  expect(res.status).toBe(201);
  expect(res.headers.location).toBe(`${negocio.ruta}/pedidos/${res.body.id}`);
  expect(res.body).toMatchObject({
    numero: 1,
    estado: 'recibido',
    mesa: 'Mesa 4',
    totalCentimos: 3000,
    lineas: [
      {
        cantidad: 2,
        precioUnitarioCentimos: 1500,
        toppings: [
          { nombre: 'Galleta', incluido: true, precioCentimos: 0 },
          { nombre: 'Fudge', incluido: false, precioCentimos: 200 },
        ],
      },
    ],
  });
  expect(res.body.seguimiento).toMatch(/^[a-zA-Z0-9_-]{43}$/);
});

test('Pedido con nombre para llevar', async () => {
  const res = await request(app)
    .post(`${negocio.ruta}/pedidos`)
    .set('Authorization', `Bearer ${negocio.mesa.token}`)
    .set('Idempotency-Key', randomUUID())
    .send({
      cliente: { nombre: '  Valeria   Ríos ' },
      consumo: 'llevar',
      lineas: [negocio.lineaCopa],
    });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ cliente: { nombre: 'Valeria Ríos' }, consumo: 'llevar' });
  const seguido = await request(app)
    .get(`${negocio.ruta}/pedidos/${res.body.id}`)
    .set('Authorization', `Bearer ${res.body.seguimiento}`);
  expect(seguido.body).toMatchObject({ cliente: { nombre: 'Valeria Ríos' }, consumo: 'llevar' });
});

test('Pedido sin nombre', async () => {
  for (const cuerpo of [
    { consumo: 'mesa', lineas: [negocio.lineaCopa] },
    { cliente: { nombre: '   ' }, consumo: 'mesa', lineas: [negocio.lineaCopa] },
    { cliente: { nombre: ' V ' }, consumo: 'mesa', lineas: [negocio.lineaCopa] },
    { cliente: { nombre: 'Valeria' }, consumo: 'delivery', lineas: [negocio.lineaCopa] },
  ]) {
    const res = await request(app)
      .post(`${negocio.ruta}/pedidos`)
      .set('Authorization', `Bearer ${negocio.mesa.token}`)
      .set('Idempotency-Key', randomUUID())
      .send(cuerpo);
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('solicitud-invalida');
  }
  expect(await cantidadDePedidos()).toBe(0);
});

test('Precio enviado por el navegador', async () => {
  for (const cuerpo of [
    { ...QUIEN, lineas: [{ ...negocio.lineaCopa, precioCentimos: 1 }] },
    { ...QUIEN, lineas: [negocio.lineaCopa], totalCentimos: 1 },
  ]) {
    const res = await enviar().send(cuerpo);
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('solicitud-invalida');
  }
  expect(await cantidadDePedidos()).toBe(0);
});

test('Número correlativo por negocio', async () => {
  await duenio.query('insert into contadores_de_pedidos values ($1, 7)', [negocio.negocioId]);
  const res = await enviar();
  const otro = await negocioParaPedidos(duenio, 'otro-correlativo');
  ids.push(otro.negocioId);
  const segundo = await request(app)
    .post(`${otro.ruta}/pedidos`)
    .set('Authorization', `Bearer ${otro.mesa.token}`)
    .set('Idempotency-Key', randomUUID())
    .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas: [otro.lineaCopa] });
  expect([res.body.numero, segundo.body.numero]).toEqual([8, 1]);
});

test('Línea no disponible', async () => {
  await duenio.query('update productos set disponible = false where id = $1', [negocio.torta]);
  const res = await enviar([negocio.lineaCopa, negocio.lineaTorta]);
  expect(res.status).toBe(422);
  expect(res.body).toMatchObject({
    codigo: 'pedido-rechazado',
    lineas: [{ indice: 1, motivo: 'producto-no-disponible' }],
  });
  expect(await cantidadDePedidos()).toBe(0);
});

test('Sabores fuera de rango', async () => {
  for (const saborIds of [[], negocio.saborIds]) {
    const res = await enviar([{ ...negocio.lineaCopa, saborIds }]);
    expect(res.status).toBe(422);
    expect(res.body.lineas).toEqual([{ indice: 0, motivo: 'sabores-fuera-de-rango' }]);
  }
});

test('Reserva registrada', async () => {
  const res = await enviar([{ ...negocio.lineaTorta, cantidad: 2 }]);
  expect(res.status).toBe(201);
  expect(await existencias()).toEqual([10, 10]);
  const { rows } = await duenio.query(
    'select m.cantidad from movimientos_de_existencia m join reservas r on m.reserva_id = r.id where r.pedido_id = $1',
    [res.body.id],
  );
  expect(rows).toEqual([{ cantidad: -2 }]);
});

test('Stock insuficiente sin reserva parcial', async () => {
  await duenio.query('update existencias set cantidad = 1 where producto_id = $1', [negocio.torta]);
  const res = await enviar([negocio.lineaCopa, { ...negocio.lineaTorta, cantidad: 2 }]);
  expect(res.status).toBe(422);
  expect(res.body.lineas).toEqual([{ indice: 1, motivo: 'stock-insuficiente' }]);
  expect(await existencias()).toEqual([1, 10]);
  expect(await cantidadDePedidos()).toBe(0);
});

test('Estado con la clave de seguimiento', async () => {
  const creado = await enviar();
  const estado = await request(app)
    .get(creado.headers.location as string)
    .set('Authorization', `Bearer ${creado.body.seguimiento}`);
  expect(estado.status).toBe(200);
  expect(estado.body).toMatchObject({ numero: 1, estado: 'recibido', totalCentimos: 3000 });
  expect(estado.body).not.toHaveProperty('seguimiento');
});

test('Clave de seguimiento ajena', async () => {
  const a = await enviar();
  const b = await enviar([negocio.lineaCopa], randomUUID(), negocio.segundaMesa.token);
  for (const url of [a.headers.location as string, `${negocio.ruta}/pedidos/${randomUUID()}`]) {
    const res = await request(app).get(url).set('Authorization', `Bearer ${b.body.seguimiento}`);
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('pedido-no-encontrado');
  }
});
