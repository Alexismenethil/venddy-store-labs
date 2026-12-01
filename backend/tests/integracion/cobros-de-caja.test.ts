import { randomUUID } from 'node:crypto';
import { entornoDeCaja } from '../ayuda/caja-de-prueba';

const { crear } = entornoDeCaja();
let local: Awaited<ReturnType<typeof crear>>;
beforeEach(async () => {
  local = await crear();
});

test('Cuentas por mesa', async () => {
  await local.abrir();
  await local.cobrarFresco();
  const primero = await local.pedidoTortas();
  await local.pedidoTortas(1);
  await local.pedidoTortas(1, local.segundaMesa.token);
  const r = await local.autorizar('get', '/caja/cuentas', local.tokens.luis);
  expect(r.status).toBe(200);
  expect(r.body.cuentas).toHaveLength(2);
  expect(r.body.cuentas[0]).toMatchObject({
    mesa: local.mesa.nombre,
    totalCentimos: 3600,
    pedidos: [{ id: primero.id }, expect.any(Object)],
  });
  expect(r.body.cuentas[1]).toMatchObject({ mesa: local.segundaMesa.nombre, totalCentimos: 1200 });
});
test('Cuenta con los nombres de sus pedidos', async () => {
  await local.abrir();
  for (const [nombre, consumo] of [
    ['Valeria', 'llevar'],
    ['Diego', 'mesa'],
  ])
    expect(
      (
        await local
          .autorizar('post', '/pedidos', local.mesa.token)
          .set('Idempotency-Key', crypto.randomUUID())
          .send({ cliente: { nombre }, consumo, lineas: [local.lineaTorta] })
      ).status,
    ).toBe(201);
  const r = await local.autorizar('get', '/caja/cuentas', local.tokens.luis);
  expect(r.body.cuentas[0].pedidos).toMatchObject([
    { cliente: { nombre: 'Valeria' }, consumo: 'llevar' },
    { cliente: { nombre: 'Diego' }, consumo: 'mesa' },
  ]);
});
test('Cobro en efectivo con vuelto', async () => {
  await local.abrir();
  const p = await local.pedidoTortas(2);
  const r = await local.cobrar([p.id], 2400, [
    { medio: 'efectivo', montoCentimos: 2400, recibidoCentimos: 5000 },
  ]);
  expect(r.status).toBe(201);
  expect(r.body).toMatchObject({ vueltoCentimos: 2600, pedidos: [{ id: p.id }] });
  expect((await local.autorizar('get', '/caja/cuentas', local.tokens.luis)).body.cuentas).toEqual(
    [],
  );
});
const pagosMixtos = [
  { medio: 'yape', montoCentimos: 1000, recibidoCentimos: undefined },
  { medio: 'efectivo', montoCentimos: 1400, recibidoCentimos: 1400 },
];
test('Cobro mixto', async () => {
  await local.abrir();
  const p = await local.pedidoTortas();
  const r = await local.cobrar([p.id], 2400, pagosMixtos);
  expect(r.status).toBe(201);
  expect(r.body).toMatchObject({
    numeroDeNota: 'NV-000001',
    pagos: expect.arrayContaining(
      pagosMixtos.map(({ medio, montoCentimos }) => ({
        medio,
        montoCentimos,
        ...(medio === 'efectivo' && { recibidoCentimos: 1400 }),
      })),
    ),
  });
});
test('Pagos que no cuadran', async () => {
  await local.abrir();
  const p = await local.pedidoTortas();
  const r = await local.cobrar([p.id], 2400, [
    { medio: 'yape', montoCentimos: 2050, recibidoCentimos: undefined },
  ]);
  expect(r.status).toBe(422);
  expect(r.body.codigo).toBe('pagos-no-cuadran');
  expect((await local.turno()).body.turno.cobros).toBe(0);
});
test('Importe cambiado antes de cobrar', async () => {
  await local.abrir();
  const p = await local.pedidoTortas();
  expect((await local.retirar(p.id, 1)).status).toBe(200);
  const r = await local.cobrar([p.id], 2400);
  expect(r.status).toBe(409);
  expect(r.body.codigo).toBe('importe-cambiado');
});
test('Pedidos de mesas distintas', async () => {
  await local.abrir();
  const a = await local.pedidoTortas(),
    b = await local.pedidoTortas(1, local.segundaMesa.token);
  const r = await local.cobrar([a.id, b.id], 3600);
  expect(r.status).toBe(422);
  expect(r.body.codigo).toBe('cuenta-no-valida');
});
test('Pedido ya cobrado', async () => {
  await local.abrir();
  const r = await local.cobrarFresco();
  expect((await local.cobrar([r.pedidos[0].id], 1200)).body.codigo).toBe('pedido-cobrado');
});
test('Cobro con el turno cerrado', async () => {
  const p = await local.pedidoTortas();
  const r = await local.cobrar([p.id], 2400);
  expect(r.status).toBe(409);
  expect(r.body.codigo).toBe('turno-cerrado');
});
test('Cobro repetido con la misma clave', async () => {
  await local.abrir();
  const p = await local.pedidoTortas();
  const clave = randomUUID();
  const a = await local.cobrar([p.id], 2400, pagosMixtos, clave);
  expect((await local.cerrar(11400)).status).toBe(200);
  const b = await local.cobrar([p.id], 2400, [...pagosMixtos].reverse(), clave);
  expect([a.status, b.status]).toEqual([201, 200]);
  expect(a.body).toEqual(b.body);
  expect((await local.cobrar([p.id], 2400, undefined, clave)).body.codigo).toBe(
    'clave-de-idempotencia-reutilizada',
  );
});
test('Mil reintentos del cobro', async () => {
  await local.abrir();
  const p = await local.pedidoTortas();
  const clave = randomUUID();
  const notas = new Set<string>();
  let nuevos = 0;
  for (let lote = 0; lote < 20; lote++) {
    const respuestas = await Promise.all(
      Array.from({ length: 50 }, () => local.cobrar([p.id], 2400, pagosMixtos, clave)),
    );
    for (const res of respuestas) {
      expect([200, 201]).toContain(res.status);
      if (res.status === 201) nuevos++;
      notas.add(`${res.body.id}:${res.body.numeroDeNota}`);
    }
  }
  const resumen = await local.turno();
  const { rows } = await local.propietario.query<{
    cobros: number;
    notas: number;
    pendientes: number;
  }>(
    'select (select count(*)::int from cobros where negocio_id = $1) cobros, (select ultimo from contadores_de_notas where negocio_id = $1) notas, (select count(*)::int from claves_de_cobro where negocio_id = $1 and cobro_id is null) pendientes',
    [local.negocioId],
  );
  expect(nuevos).toBe(1);
  expect(notas.size).toBe(1);
  expect(resumen.body.turno.cobros).toBe(1);
  expect(rows[0]).toEqual({ cobros: 1, notas: 1, pendientes: 0 });
}, 55_000);
test('Nota del cobro', async () => {
  await local.abrir();
  const p = await local.pedidoTortas();
  const r = await local.cobrar([p.id], 2400, pagosMixtos);
  const nota = await local.autorizar('get', `/caja/cobros/${r.body.id}`, local.tokens.luis);
  expect(nota.status).toBe(200);
  expect(nota.body).toEqual(r.body);
  expect(nota.body).toMatchObject({
    cajero: 'Luis',
    leyenda: expect.stringContaining('sin validez tributaria'),
    pedidos: [{ lineas: [{ producto: 'Torta de chocolate' }] }],
  });
});
test('Número de nota correlativo por negocio', async () => {
  await local.abrir();
  const a = await local.cobrarFresco();
  const b = await local.cobrarFresco();
  const otro = await crear();
  await otro.abrir();
  const c = await otro.cobrarFresco();
  expect([a.numeroDeNota, b.numeroDeNota, c.numeroDeNota]).toEqual([
    'NV-000001',
    'NV-000002',
    'NV-000001',
  ]);
});
test('Cobros del turno', async () => {
  await local.abrir();
  const uno = await local.cobrarFresco(),
    dos = await local.cobrarFresco();
  await local.cerrar(12400);
  const r = await local.autorizar('get', '/caja/cobros', local.tokens.luis);
  expect(r.status).toBe(200);
  expect(r.body.cobros.map(({ id }: { id: string }) => id)).toEqual([dos.id, uno.id]);
});
test('Nota de otro negocio', async () => {
  const otro = await crear();
  await otro.abrir();
  const nota = await otro.cobrarFresco();
  const r = await local.autorizar('get', `/caja/cobros/${nota.id}`, local.tokens.luis);
  expect(r.status).toBe(404);
  expect(r.body.codigo).toBe('cobro-no-encontrado');
});
