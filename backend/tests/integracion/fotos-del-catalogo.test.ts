import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';
import sharp from 'sharp';
import { entornoDeCaja } from '../ayuda/caja-de-prueba';

const configuracion = {
  origenWeb: 'http://localhost:3000',
  limitePorMinuto: 1000,
  proxiesConfiables: 0,
  cartaTtlMs: 20000,
  secretoDeSeguimiento: 'secreto-ficticio-para-pruebas-solamente',
  pedidosPorMinutoPorMesa: 100,
  directorioDeFotos: '',
  urlPublicaDeFotos: 'http://localhost:4000/fotos',
};
const { crear } = entornoDeCaja({ configuracion });
let local: Awaited<ReturnType<typeof crear>>;
beforeAll(async () => {
  configuracion.directorioDeFotos = await mkdtemp(join(tmpdir(), 'venddy-fotos-prueba-'));
});
afterAll(async () => {
  await rm(configuracion.directorioDeFotos, { recursive: true, force: true });
});
beforeEach(async () => {
  local = await crear();
});

function subir(imagen: Buffer, mime = 'image/jpeg', ruta = `productos/${local.torta}/foto`) {
  return local
    .autorizar('put', `/catalogo/${ruta}`, local.tokens.ana)
    .set('Content-Type', mime)
    .send(imagen);
}
function archivo(url: string) {
  return local.cliente.get(new URL(url).pathname);
}
function imagen(width: number, height: number, background = '#266B57') {
  return sharp({ create: { width, height, channels: 3, background } });
}
async function fotoEnCarta(id = local.torta) {
  const res = await local.autorizar('get', '/carta');
  const productos = res.body.secciones.flatMap((s: { productos: unknown[] }) => s.productos);
  return productos.find((p: { id: string }) => id === p.id);
}

test('Foto de producto guardada', async () => {
  const bytes = await imagen(3000, 4000)
    .jpeg()
    .withMetadata({ orientation: 6 })
    .withExifMerge({
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '9/1 12/1 1/1' },
    })
    .toBuffer();
  expect((await sharp(bytes).metadata()).exif).toBeDefined();
  const res = await subir(bytes);
  expect(res.status).toBe(200);
  const normalizada = await archivo(res.body.foto);
  expect(normalizada).toMatchObject({
    status: 200,
    headers: {
      'content-type': 'image/webp',
      'cache-control': 'public, max-age=31536000, immutable',
      'cross-origin-resource-policy': 'cross-origin',
    },
  });
  const meta = await sharp(normalizada.body).metadata();
  expect(meta).toMatchObject({ format: 'webp', width: 1200, height: 1500 });
  expect(meta.exif).toBeUndefined();
  expect(meta.icc).toBeUndefined();
  expect(await fotoEnCarta()).toMatchObject({ foto: res.body.foto });
});

test('Archivo que no es imagen', async () => {
  const antes = await fotoEnCarta();
  const res = await subir(Buffer.from('%PDF-1.5\nDocumento de prueba'));
  expect(res).toMatchObject({ status: 422, body: { codigo: 'foto-no-valida' } });
  expect(await fotoEnCarta()).toEqual(antes);
});

test('Imagen con demasiados píxeles', async () => {
  const bytes = await imagen(20, 20).png().toBuffer();
  // El encabezado PNG declara dimensiones enormes sin reservar memoria para píxeles.
  bytes.writeUInt32BE(20_000, 16);
  bytes.writeUInt32BE(20_000, 20);
  bytes.writeUInt32BE(crc32(bytes.subarray(12, 29)), 29);
  const res = await subir(bytes, 'image/png');
  expect(res).toMatchObject({ status: 422, body: { codigo: 'foto-no-valida' } });
});

test('Foto de más de 8 MB', async () => {
  const res = await subir(Buffer.alloc(9 * 1024 * 1024));
  expect(res).toMatchObject({ status: 413, body: { codigo: 'foto-demasiado-grande' } });
});

test('Foto reemplazada', async () => {
  const antes = await subir(await imagen(300, 400).jpeg().toBuffer());
  expect(antes.status).toBe(200);
  const pedido = await local.pedidoTortas(1);
  const despues = await subir(await imagen(300, 400, '#D93F22').webp().toBuffer(), 'image/webp');
  expect(despues.status).toBe(200);
  expect(despues.body.foto).not.toEqual(antes.body.foto);
  expect((await archivo(antes.body.foto)).status).toBe(200);
  expect(await fotoEnCarta()).toMatchObject({ foto: despues.body.foto });
  expect(
    (await local.autorizar('delete', `/catalogo/productos/${local.torta}/foto`, local.tokens.ana))
      .status,
  ).toBe(204);
  expect(await fotoEnCarta()).toMatchObject({ foto: null });
  const { rows } = await local.propietario.query(
    'select foto from lineas_de_pedido where pedido_id = $1',
    [pedido.id],
  );
  expect(rows).toEqual([{ foto: antes.body.foto }]);
});

test('Foto de sabor cuadrada', async () => {
  const sabor = local.saborIds[1];
  const res = await subir(
    await imagen(1200, 800).png().toBuffer(),
    'image/png',
    `sabores/${sabor}/foto`,
  );
  expect(res.status).toBe(200);
  expect(await sharp((await archivo(res.body.foto)).body).metadata()).toMatchObject({
    width: 480,
    height: 480,
  });
  expect(await fotoEnCarta(local.lineaCopa.productoId)).toMatchObject({
    sabores: expect.arrayContaining([expect.objectContaining({ id: sabor, foto: res.body.foto })]),
  });
});

test('Ruta fuera del directorio de fotos', async () => {
  for (const ruta of ['/fotos/', '/fotos/../.env', '/fotos/%2e%2e/package.json'])
    expect((await local.cliente.get(ruta)).status).toBe(404);
});

test('Tema guardado desde la administración', async () => {
  const fondo = await subir(
    await imagen(2000, 1200).png().toBuffer(),
    'image/png',
    'tema/foto-de-fondo',
  );
  expect(fondo.status).toBe(200);
  expect(await sharp((await archivo(fondo.body.foto)).body).metadata()).toMatchObject({
    width: 1600,
    height: 960,
  });
  const guardar = await local
    .autorizar('put', '/catalogo/tema', local.tokens.ana)
    .send({ paleta: 'carbon', estiloDeFondo: 'foto' });
  expect(guardar).toMatchObject({
    status: 200,
    body: {
      preferencias: { paleta: 'carbon' },
      tema: { paleta: 'carbon', estiloDeFondo: 'foto' },
      fotoDeFondo: fondo.body.foto,
    },
  });
  expect((await local.autorizar('get', '/carta')).body).toMatchObject({
    tema: { paleta: 'carbon' },
    fotoDeFondo: fondo.body.foto,
  });
  expect(
    (await local.autorizar('delete', '/catalogo/tema/foto-de-fondo', local.tokens.ana)).status,
  ).toBe(204);
  expect((await local.autorizar('get', '/carta')).body).toMatchObject({
    tema: { estiloDeFondo: 'liso' },
    fotoDeFondo: null,
  });
});

test('Fondo con foto sin foto guardada', async () => {
  const res = await local
    .autorizar('put', '/catalogo/tema', local.tokens.ana)
    .send({ estiloDeFondo: 'foto' });
  expect(res).toMatchObject({ status: 422, body: { codigo: 'foto-de-fondo-requerida' } });
});
