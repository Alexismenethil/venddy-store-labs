import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { idFijo } from '../../prisma/semilla';
import { PrismaClient } from '../../src/generated/prisma/client';
import { entornoDeCaja } from '../ayuda/caja-de-prueba';
import { URL_PRUEBAS_APP, URL_PRUEBAS_PROPIETARIO } from '../ayuda/entorno-de-pruebas';
import { type ConsultaRegistrada, revisarConsultas } from '../ayuda/revisor-de-consultas';
import { prepararEnsayo } from '../carga/preparar-ensayo';

jest.setTimeout(60_000);

const pool = new Pool({ connectionString: URL_PRUEBAS_APP, max: 4 });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
  log: [{ emit: 'event', level: 'query' }],
});
const consultas: ConsultaRegistrada[] = [];
prisma.$on('query', ({ query, params }) =>
  consultas.push({ consulta: query, parametros: JSON.parse(params) }),
);
const caja = entornoDeCaja({ prisma });
const conVolumen = idFijo('negocio:volumen-01');

beforeAll(async () => {
  await prepararEnsayo({
    url: URL_PRUEBAS_PROPIETARIO,
    negocios: 2,
    dias: 30,
    pedidosPorDia: 60,
    demostracion: false,
    prefijo: 'volumen',
    salida: path.join(tmpdir(), `venddy-volumen-${randomUUID()}.json`),
  });
  const propietario = new Pool({ connectionString: URL_PRUEBAS_PROPIETARIO, max: 1 });
  await propietario.query('ANALYZE');
  await propietario.end();
});

afterAll(async () => {
  const propietario = new Pool({ connectionString: URL_PRUEBAS_PROPIETARIO, max: 1 });
  await propietario.query("DELETE FROM negocios WHERE subdominio ~ '^volumen-[0-9]{2}$'");
  await propietario.end();
  await prisma.$disconnect();
  await pool.end();
});

test('Consultas de la API con índice', async () => {
  const local = await caja.crear();
  const { ana, luis, maria, jorge } = local.tokens;
  const ok = (estado: number) => expect([200, 201, 204]).toContain(estado);

  const pedido = await local.pedido();
  ok((await local.cliente.get(`${local.ruta}/carta`)).status);
  ok((await local.autorizar('get', `/pedidos/${pedido.id}`, pedido.seguimiento)).status);
  const tablero = await local.autorizar('get', '/cocina', maria);
  ok(tablero.status);
  ok(
    (await local.autorizar('post', '/cocina/vistas', maria).send({ comandaIds: [pedido.cocina] }))
      .status,
  );
  for (const [comanda, token] of [
    [pedido.cocina, maria],
    [pedido.barra, jorge],
  ] as const)
    ok(
      (
        await local
          .autorizar('put', `/cocina/comandas/${comanda}/estado`, token)
          .send({ estado: 'lista' })
      ).status,
    );
  ok((await local.autorizar('post', `/cocina/pedidos/${pedido.id}/entrega`, maria)).status);

  ok((await local.abrir()).status);
  ok((await local.turno()).status);
  ok((await local.autorizar('get', '/caja/cuentas', luis)).status);
  const tortas = await local.pedidoTortas(2);
  ok((await local.retirar(tortas.id, 1)).status);
  const aAnular = await local.pedidoTortas(1);
  ok((await local.anular(aAnular.id)).status);
  ok(
    (
      await local.cobrar(
        [pedido.id],
        (
          await local.autorizar('get', `/pedidos/${pedido.id}`, pedido.seguimiento)
        ).body.totalCentimos,
      )
    ).status,
  );

  const catalogo = await local.autorizar('get', '/catalogo', ana);
  ok(catalogo.status);
  const creado = await local.autorizar('post', '/catalogo/productos', ana).send({
    seccionId: catalogo.body.secciones[0].id,
    nombre: 'Infusión de la revisión',
    tamanos: [{ nombre: 'Taza', precioCentimos: 800, saboresMaximos: 0 }],
  });
  ok(creado.status);
  ok(
    (
      await local
        .autorizar('patch', `/catalogo/productos/${creado.body.id}`, ana)
        .send({ disponible: false })
    ).status,
  );
  ok((await local.autorizar('delete', `/catalogo/productos/${creado.body.id}`, ana)).status);

  const inventario = await local.autorizar('get', '/inventario', ana);
  ok(inventario.status);
  const [existencia] = inventario.body.existencias;
  ok(
    (
      await local
        .autorizar('post', `/inventario/${existencia.id}/ajustes`, ana)
        .set('Idempotency-Key', randomUUID())
        .send({ tipo: 'entrada', cantidad: 3 })
    ).status,
  );
  ok((await local.autorizar('get', `/inventario/${existencia.id}/movimientos`, ana)).status);
  ok((await local.autorizar('get', '/sesion', ana)).status);
  const ayer = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(
    new Date(Date.now() - 86_400_000),
  );
  for (const ruta of ['/reportes/ventas', '/reportes/ventas.csv'])
    ok((await local.autorizar('get', `${ruta}?desde=${ayer}&hasta=${ayer}`, ana)).status);

  const { revisadas, sinIndice, sinPlan } = await revisarConsultas(pool, conVolumen, consultas);
  expect(sinPlan).toEqual([]);
  expect(sinIndice).toEqual([]);
  expect(revisadas).toBeGreaterThan(40);
});

test('Consulta sin índice detectada', async () => {
  const consulta = 'SELECT id FROM pedidos WHERE total_centimos = $1';
  const { sinIndice } = await revisarConsultas(pool, conVolumen, [
    { consulta, parametros: [1500] },
  ]);
  expect(sinIndice).toEqual([
    { tabla: 'pedidos', motivo: 'recorre los datos del negocio', consulta },
  ]);
});
