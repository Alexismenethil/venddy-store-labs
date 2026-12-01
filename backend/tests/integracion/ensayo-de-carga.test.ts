import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Pool } from 'pg';
import request from 'supertest';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import { CanalDeTiempoReal } from '../../src/compartido/infraestructura/tiempo-real';
import { crearAppDePrueba } from '../ayuda/app-de-prueba';
import { esperarHasta, URL_PRUEBAS_PROPIETARIO } from '../ayuda/entorno-de-pruebas';
import { crearPoolAplicacion, crearPoolPropietario } from '../ayuda/negocios-de-prueba';
import { MedidorDeLlegada } from '../carga/medir-llegada-a-cocina';
import { type AccesosDelNegocio, prepararEnsayo } from '../carga/preparar-ensayo';
import { percentil } from '../carga/resumen-del-ensayo';

jest.setTimeout(60_000);

const RAIZ = path.resolve(__dirname, '..', '..', '..');
const INTEGRIDAD = path.resolve(__dirname, '..', 'carga', 'integridad.sql');
const PATRON = '^ensayo-0[12]$';

let propietario: Pool;
let aplicacion: Pool;
let carpeta: string;
let negocios: AccesosDelNegocio[];
const canal = new CanalDeTiempoReal('http://localhost:3000', 50);

beforeAll(async () => {
  propietario = crearPoolPropietario();
  aplicacion = crearPoolAplicacion();
  carpeta = await mkdtemp(path.join(tmpdir(), 'venddy-ensayo-'));
});
afterAll(async () => {
  await propietario.query("DELETE FROM negocios WHERE subdominio ~ '^ensayo-[0-9]{2}$'");
  await new Promise<void>((resolve) => canal.cerrar(() => resolve()));
  await Promise.all([propietario.end(), aplicacion.end(), rm(carpeta, { recursive: true })]);
});

const app = () => crearAppDePrueba({ prisma: crearClientePrisma(aplicacion) });
const ruta = (negocio: AccesosDelNegocio) => `/api/v1/negocios/${negocio.subdominio}`;
const persona = (negocio: AccesosDelNegocio, rol: string) => {
  const encontrada = negocio.personal.find((p) => p.rol === rol);
  if (!encontrada) throw new Error(`Falta ${rol} en ${negocio.subdominio}.`);
  return encontrada;
};

function pedir(cliente: ReturnType<typeof request>, negocio: AccesosDelNegocio, mesa = 0) {
  const producto = negocio.productos.find(({ controlado }) => !controlado);
  if (!producto) throw new Error(`Falta un producto sin stock en ${negocio.subdominio}.`);
  const { productoId, tamanoId } = producto;
  return cliente
    .post(`${ruta(negocio)}/pedidos`)
    .set('Authorization', `Bearer ${negocio.mesas[mesa]?.token}`)
    .set('Idempotency-Key', randomUUID())
    .send({
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [{ productoId, tamanoId, cantidad: 1, saborIds: [], toppingIds: [], nota: '' }],
    });
}

function revisarIntegridad() {
  const base = new URL(URL_PRUEBAS_PROPIETARIO).pathname.slice(1);
  return spawnSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'db',
      'psql',
      '-U',
      'venddy_propietario',
      '-d',
      base,
      '-v',
      `patron=${PATRON}`,
      '-f',
      '-',
    ],
    { cwd: RAIZ, input: readFileSync(INTEGRIDAD, 'utf8'), encoding: 'utf8' },
  );
}

test('Base de desarrollo protegida', async () => {
  const salida = path.join(carpeta, 'ajeno.json');
  await expect(
    prepararEnsayo({
      url: 'postgresql://venddy_propietario:clave@localhost:5435/venddy',
      negocios: 1,
      salida,
    }),
  ).rejects.toThrow('_ensayo o _pruebas');
  expect(existsSync(salida)).toBe(false);
});

test('Datos del ensayo preparados', async () => {
  const salida = path.join(carpeta, 'accesos.json');
  const resumen = await prepararEnsayo({
    url: URL_PRUEBAS_PROPIETARIO,
    negocios: 2,
    mesas: 3,
    dias: 1,
    pedidosPorDia: 4,
    demostracion: false,
    salida,
  });
  expect(resumen).toMatchObject({ negocios: 2, mesas: 6, pedidos: 8 });
  const { rows } = await propietario.query<{
    subdominio: string;
    mesas: number;
    personal: number;
    abiertos: number;
    cobrados: number;
    ayer: number;
  }>(
    `
    SELECT n.subdominio,
      (SELECT count(*)::int FROM mesas m WHERE m.negocio_id = n.id) AS mesas,
      (SELECT count(*)::int FROM personal p WHERE p.negocio_id = n.id AND p.activo) AS personal,
      (SELECT count(*)::int FROM turnos_de_caja t WHERE t.negocio_id = n.id AND t.cerrado_en IS NULL) AS abiertos,
      (SELECT count(*)::int FROM pedidos p WHERE p.negocio_id = n.id AND p.cobro_id IS NOT NULL) AS cobrados,
      (SELECT count(*)::int FROM pedidos p WHERE p.negocio_id = n.id
        AND p.recibido_en::date = current_date - 1) AS ayer
    FROM negocios n WHERE n.subdominio ~ $1 ORDER BY 1`,
    [PATRON],
  );
  expect(rows).toEqual(
    ['ensayo-01', 'ensayo-02'].map((subdominio) => ({
      subdominio,
      mesas: 3,
      personal: 4,
      abiertos: 1,
      cobrados: 4,
      ayer: 4,
    })),
  );
  negocios = JSON.parse(await readFile(salida, 'utf8')).negocios;
  expect(negocios.map(({ subdominio }) => subdominio)).toEqual(['ensayo-01', 'ensayo-02']);
  for (const negocio of negocios) {
    expect(negocio.mesas).toHaveLength(3);
    expect(negocio.personal.map(({ rol }) => rol).sort()).toEqual([
      'administrador',
      'caja',
      'preparacion',
    ]);
    expect(negocio.productos.some(({ controlado }) => controlado)).toBe(true);
    const mesa = await request(app())
      .get(`${ruta(negocio)}/mesa`)
      .set('Authorization', `Bearer ${negocio.mesas[0]?.token}`);
    expect(mesa.status).toBe(200);
  }
});

test('Integridad después del ensayo', async () => {
  const [negocio] = negocios;
  if (!negocio) throw new Error('Falta preparar el ensayo.');
  const cliente = request(app());
  const pendiente = await pedir(cliente, negocio);
  const anulado = await pedir(cliente, negocio, 1);
  expect([pendiente.status, anulado.status]).toEqual([201, 201]);
  const anulacion = await cliente
    .post(`${ruta(negocio)}/pedidos/${anulado.body.id}/anulacion`)
    .set('Authorization', `Bearer ${persona(negocio, 'caja').token}`)
    .send({ motivo: 'Mesa equivocada en el ensayo' });
  expect(anulacion.status).toBe(200);
  const revision = revisarIntegridad();
  expect(revision.stdout).toContain('Integridad aprobada');
  expect(revision.status).toBe(0);
});

test('Pedido sin comanda detectado', async () => {
  const [negocio] = negocios;
  if (!negocio) throw new Error('Falta preparar el ensayo.');
  const pedido = await pedir(request(app()), negocio, 2);
  expect(pedido.status).toBe(201);
  await propietario.query('DELETE FROM comandas WHERE pedido_id = $1', [pedido.body.id]);
  const revision = revisarIntegridad();
  expect(revision.status).not.toBe(0);
  expect(revision.stdout).toContain('pedido-sin-comanda');
  expect(revision.stderr).toContain('Integridad incumplida');
});

test('Llegada a cocina medida', async () => {
  const [, negocio] = negocios;
  if (!negocio) throw new Error('Falta preparar el ensayo.');
  const servidor = crearAppDePrueba({
    prisma: crearClientePrisma(aplicacion),
    canalDeTiempoReal: canal,
  }).listen();
  canal.adjuntar(servidor);
  const origen = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  const medidor = new MedidorDeLlegada(origen);
  try {
    await medidor.conectar([
      { subdominio: negocio.subdominio, token: persona(negocio, 'administrador').token },
    ]);
    for (const mesa of [0, 1, 2])
      expect((await pedir(request(servidor), negocio, mesa)).status).toBe(201);
    await esperarHasta(() => medidor.llegadas.length === 3, 5_000);
    const demoras = medidor.llegadas.map(({ demoraMs }) => demoraMs);
    expect(demoras.every((demora) => Number.isFinite(demora) && demora < 5_000)).toBe(true);
    expect(percentil(demoras, 95)).toBe(Math.max(...demoras));
  } finally {
    medidor.cerrar();
    servidor.close();
  }
});
