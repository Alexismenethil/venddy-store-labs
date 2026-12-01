import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { entornoDeCaja } from '../ayuda/caja-de-prueba';

const { crear } = entornoDeCaja();
let local: Awaited<ReturnType<typeof crear>>;
beforeEach(async () => {
  local = await crear();
});

type Metodo = Parameters<typeof local.autorizar>[0];
function peticion(metodo: Metodo, ruta = '', token = local.tokens.ana) {
  return local.autorizar(metodo, `/catalogo${ruta}`, token);
}
async function catalogo() {
  const res = await peticion('get');
  expect(res.status).toBe(200);
  return res.body;
}
async function carta() {
  const res = await local.autorizar('get', '/carta');
  expect(res.status).toBe(200);
  return res.body;
}
const productos = (c: { secciones: { productos: Record<string, unknown>[] }[] }) =>
  c.secciones.flatMap(({ productos }) => productos);
const producto = (c: Parameters<typeof productos>[0], id: string) =>
  productos(c).find((p) => p.id === id);
const vaso = { nombre: 'Vaso', precioCentimos: 800, saboresMaximos: 0, disponible: true };
const jarra = { ...vaso, nombre: 'Jarra', precioCentimos: 2000 };

function crearProducto(tamanos = [vaso, jarra], nombre = 'Limonada') {
  return peticion('post', '/productos').send({ nombre, seccionId: local.bebidas, tamanos });
}
function edicion(p: {
  id: string;
  nombre: string;
  seccionId: string;
  version: number;
  tamanos: unknown[];
  saborIds?: string[];
  toppings?: unknown[];
  descripcion?: string;
}) {
  return {
    nombre: p.nombre,
    seccionId: p.seccionId,
    version: p.version,
    tamanos: p.tamanos,
    saborIds: p.saborIds,
    toppings: p.toppings,
    descripcion: p.descripcion,
  };
}

test('Catálogo con lo oculto', async () => {
  await local.propietario.query('update secciones set visible = false where id = $1', [
    local.dulces,
  ]);
  const datos = await catalogo();
  expect(datos.secciones).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: local.dulces, visible: false })]),
  );
  expect(producto(datos, local.torta)).toMatchObject({ stock: { cantidad: 12 }, version: 1 });
});

test('Catálogo sin permiso', async () => {
  expect(await peticion('get', '', local.tokens.luis)).toMatchObject({
    status: 403,
    body: { codigo: 'permiso-denegado' },
  });
});

test('Sección nueva al final', async () => {
  const res = await peticion('post', '/secciones').send({ nombre: 'Promociones' });
  expect(res.status).toBe(201);
  expect((await catalogo()).secciones.at(-1)).toMatchObject({
    id: res.body.id,
    nombre: 'Promociones',
  });
});

test('Secciones reordenadas', async () => {
  const uno = await peticion('put', '/secciones/orden').send({
    ids: [local.dulces, local.bebidas],
  });
  expect(uno.status).toBe(200);
  expect((await carta()).secciones[0].id).toBe(local.dulces);
  const luego = await peticion('put', '/secciones/orden').send({
    ids: [local.bebidas, local.dulces],
  });
  expect(luego.status).toBe(200);
  expect((await carta()).secciones[0].id).toBe(local.bebidas);
});

test('Orden incompleto', async () => {
  const antes = (await catalogo()).secciones;
  const res = await peticion('put', '/secciones/orden').send({ ids: [local.bebidas] });
  expect(res).toMatchObject({ status: 422, body: { codigo: 'orden-no-valido' } });
  expect((await catalogo()).secciones).toEqual(antes);
});

test('Sección con productos sin eliminar', async () => {
  const res = await peticion('delete', `/secciones/${local.bebidas}`);
  expect(res).toMatchObject({ status: 409, body: { codigo: 'seccion-con-productos' } });
  expect(producto(await catalogo(), local.torta)).toBeDefined();
});

test('Producto nuevo con tamaños', async () => {
  const res = await crearProducto();
  expect(res.status).toBe(201);
  expect(res.body.tamanos).toHaveLength(2);
  expect(
    (await carta()).secciones
      .find(({ id }: { id: string }) => id === local.bebidas)
      .productos.at(-1),
  ).toMatchObject({ nombre: 'Limonada', desdeCentimos: 800 });
});

test('Producto sin tamaños', async () => {
  expect(await crearProducto([])).toMatchObject({
    status: 422,
    body: { codigo: 'tamanos-no-validos' },
  });
  expect(productos(await catalogo()).some(({ nombre }) => nombre === 'Limonada')).toBe(false);
});

test('Copa sin sabores asignados', async () => {
  const copa = (await catalogo()).secciones.find(({ id }: { id: string }) => id === local.dulces)
    .productos[0];
  const datos = edicion(copa);
  const res = await peticion('put', `/productos/${copa.id}`).send({ ...datos, saborIds: [] });
  expect(res).toMatchObject({ status: 422, body: { codigo: 'sabores-requeridos' } });
  expect(producto(await catalogo(), copa.id)).toMatchObject({
    saborIds: datos.saborIds,
    version: datos.version,
  });
});

test('Tamaños conservados al editar', async () => {
  const { body: original } = await crearProducto();
  const datos = edicion(original);
  const tamanos = [
    original.tamanos[0],
    { ...original.tamanos[1], precioCentimos: 2600 },
    { ...vaso, nombre: 'Botella' },
  ];
  const res = await peticion('put', `/productos/${original.id}`).send({ ...datos, tamanos });
  expect(res.status).toBe(200);
  expect(res.body.tamanos.slice(0, 2).map(({ id }: { id: string }) => id)).toEqual(
    original.tamanos.map(({ id }: { id: string }) => id),
  );
  expect(res.body.tamanos[2].id).toEqual(expect.any(String));
  const pedido = await local
    .autorizar('post', '/pedidos', local.mesa.token)
    .set('Idempotency-Key', randomUUID())
    .send({
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [{ ...local.lineaTorta, productoId: original.id, tamanoId: res.body.tamanos[0].id }],
    });
  expect(pedido.status).toBe(201);
});

test('Edición con datos viejos', async () => {
  const { body } = await crearProducto();
  const primero = await peticion('put', `/productos/${body.id}`).send({
    ...edicion(body),
    tamanos: [{ ...vaso, precioCentimos: 900 }],
  });
  expect(primero.status).toBe(200);
  expect(primero.body.version).toBe(body.version + 1);
  const segundo = await peticion('put', `/productos/${body.id}`).send({
    ...edicion(body),
    descripcion: 'Otra edición',
  });
  expect(segundo).toMatchObject({ status: 409, body: { codigo: 'producto-cambiado' } });
  expect(producto(await carta(), body.id)).toMatchObject({ desdeCentimos: 900, descripcion: null });
});

test('Producto agotado desde la administración', async () => {
  expect(producto(await carta(), local.torta)).toMatchObject({ disponible: true });
  const res = await peticion('patch', `/productos/${local.torta}`).send({ disponible: false });
  const desde = performance.now();
  expect(res).toMatchObject({ status: 200, body: { version: 1 } });
  expect(producto(await carta(), local.torta)).toMatchObject({ disponible: false });
  const elapsed = performance.now() - desde;
  console.info(
    `RF-02: ${elapsed.toFixed(1)} ms desde la edición hasta la primera lectura de carta.`,
  );
  expect(elapsed).toBeLessThan(20_000);
});

test('Topping nuevo con precio', async () => {
  const res = await peticion('post', '/toppings').send({
    nombre: 'Manjar blanco',
    precioCentimos: 200,
  });
  expect(res).toMatchObject({ status: 201, body: { precioCentimos: 200 } });
  const copa = (await catalogo()).secciones.find(({ id }: { id: string }) => id === local.dulces)
    .productos[0];
  expect(
    (
      await peticion('put', `/productos/${copa.id}`).send({
        ...edicion(copa),
        toppings: [{ id: res.body.id, incluido: false }],
      })
    ).status,
  ).toBe(200);
  expect(producto(await carta(), copa.id)?.toppings).toMatchObject([
    { id: res.body.id, precioCentimos: 200 },
  ]);
});

test('Opción en uso sin eliminar', async () => {
  const res = await peticion('delete', `/sabores/${local.saborIds[1]}`);
  expect(res).toMatchObject({ status: 409, body: { codigo: 'opcion-en-uso' } });
  expect((await catalogo()).sabores).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: local.saborIds[1] })]),
  );
});

test('Producto eliminado sin stock', async () => {
  const { body: original } = await crearProducto();
  const pedido = await local
    .autorizar('post', '/pedidos', local.mesa.token)
    .set('Idempotency-Key', randomUUID())
    .send({
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
      lineas: [{ ...local.lineaTorta, productoId: original.id, tamanoId: original.tamanos[0].id }],
    });
  expect(pedido.status).toBe(201);
  expect((await peticion('delete', `/productos/${original.id}`)).status).toBe(204);
  expect(producto(await carta(), original.id)).toBeUndefined();
  const seguimiento = await local.autorizar(
    'get',
    `/pedidos/${pedido.body.id}`,
    pedido.body.seguimiento,
  );
  expect(seguimiento.body.lineas[0]).toMatchObject({
    producto: 'Limonada',
    precioUnitarioCentimos: 800,
  });
});

test('Producto con stock sin eliminar', async () => {
  const res = await peticion('delete', `/productos/${local.torta}`);
  expect(res).toMatchObject({ status: 409, body: { codigo: 'producto-con-movimientos' } });
  expect(producto(await catalogo(), local.torta)).toBeDefined();
});

test('Producto de otro negocio', async () => {
  const otro = await crear();
  const res = await peticion('patch', `/productos/${otro.torta}`).send({ disponible: false });
  expect(res).toMatchObject({ status: 404, body: { codigo: 'producto-no-encontrado' } });
  const ajeno = await otro.autorizar('get', '/catalogo', otro.tokens.ana);
  expect(producto(ajeno.body, otro.torta)).toMatchObject({ disponible: true });
});

test('Producto sin stock en la carta', async () => {
  await local.propietario.query('update existencias set cantidad = 0 where producto_id = $1', [
    local.torta,
  ]);
  expect(producto(await carta(), local.torta)).toMatchObject({ disponible: false });
});

test('Topping incluido sin stock', async () => {
  const copa = local.lineaCopa.productoId;
  await local.propietario.query(
    'insert into existencias (negocio_id, topping_id, cantidad) select negocio_id, topping_id, 0 from productos_toppings where producto_id = $1 and incluido',
    [copa],
  );
  expect(producto(await carta(), copa)).toMatchObject({ disponible: false });
});

test('Topping adicional sin stock', async () => {
  await local.propietario.query('update existencias set cantidad = 0 where topping_id = $1', [
    local.fudge,
  ]);
  expect(producto(await carta(), local.lineaCopa.productoId)).toMatchObject({
    disponible: true,
    toppings: expect.arrayContaining([
      expect.objectContaining({ id: local.fudge, disponible: false }),
    ]),
  });
});
