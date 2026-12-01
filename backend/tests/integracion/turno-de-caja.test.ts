import { entornoDeCaja } from '../ayuda/caja-de-prueba';

const { crear } = entornoDeCaja();
let local: Awaited<ReturnType<typeof crear>>;
beforeEach(async () => {
  local = await crear();
});

test('Apertura del turno', async () => {
  expect((await local.turno()).body.turno).toBeNull();
  const res = await local.abrir();
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({
    fondoCentimos: 10000,
    efectivoEsperadoCentimos: 10000,
    aperturaPorId: local.luis,
  });
});
test('Turno ya abierto', async () => {
  const respuestas = await Promise.all([local.abrir(), local.abrir(10000, local.tokens.ana)]);
  expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(respuestas.find((r) => r.status === 409)?.body.codigo).toBe('turno-abierto');
});
test('Turno sin permiso de caja', async () => {
  const res = await local.turno(local.tokens.maria);
  expect(res.status).toBe(403);
  expect(res.body.codigo).toBe('permiso-denegado');
});
test('Efectivo esperado del turno', async () => {
  await local.abrir();
  await local.mover(2000);
  const p = await local.pedidoTortas(3);
  const cobro = await local.cobrar([p.id], 3600, [
    { medio: 'efectivo', montoCentimos: 3000, recibidoCentimos: 5000 },
    { medio: 'yape', montoCentimos: 600, recibidoCentimos: undefined },
  ]);
  expect(cobro.status).toBe(201);
  expect((await local.turno()).body.turno).toMatchObject({
    efectivoEsperadoCentimos: 11000,
    totalesPorMedio: { efectivo: 3000, yape: 600 },
  });
});
test('Retiro de efectivo registrado', async () => {
  await local.abrir();
  const retiro = await local.mover(4000);
  expect(retiro.status).toBe(201);
  expect(retiro.body).toMatchObject({
    concepto: 'Compra de hielo',
    personalId: local.luis,
    tipo: 'retiro',
  });
  expect((await local.turno()).body.turno.efectivoEsperadoCentimos).toBe(6000);
});
test('Retiro mayor que el efectivo', async () => {
  await local.abrir(6000);
  const res = await local.mover(8000);
  expect(res.status).toBe(422);
  expect(res.body.codigo).toBe('efectivo-insuficiente');
  expect((await local.turno()).body.turno.efectivoEsperadoCentimos).toBe(6000);
});
test('Cierre con el arqueo cuadrado', async () => {
  await local.abrir(13000);
  const res = await local.cerrar(13000);
  expect(res.status).toBe(200);
  expect(res.body.diferenciaCentimos).toBe(0);
  expect((await local.turno()).body.turno).toBeNull();
});
test('Cierre con diferencia', async () => {
  await local.abrir(13000);
  const rechazo = await local.cerrar(12500);
  expect(rechazo.status).toBe(422);
  expect(rechazo.body.codigo).toBe('observacion-requerida');
  const cierre = await local.cerrar(12500, 'Vuelto mal entregado');
  expect(cierre.status).toBe(200);
  expect(cierre.body).toMatchObject({
    esperadoCentimos: 13000,
    diferenciaCentimos: -500,
    observacion: 'Vuelto mal entregado',
  });
});
test('Cobro durante el cierre', async () => {
  await local.propietario.query('update existencias set cantidad = 100 where producto_id = $1', [
    local.torta,
  ]);
  for (let ronda = 0; ronda < 20; ronda++) {
    const p = await local.pedidoTortas(1);
    const turno = await local.abrir();
    const cobro = local.cobrar([p.id], p.totalCentimos);
    const cierre = local.cerrar(10000, 'Prueba de concurrencia', local.tokens.ana);
    const [r, c] = await Promise.all(ronda % 2 === 0 ? [cobro, cierre] : [cierre, cobro]).then(
      (par) => (ronda % 2 === 0 ? par : par.reverse()),
    );
    expect(c?.status).toBe(200);
    if (r?.status === 201) {
      expect(c?.body.esperadoCentimos).toBe(10000 + p.totalCentimos);
    } else {
      expect(r?.status).toBe(409);
      expect(r?.body.codigo).toBe('turno-cerrado');
      expect(c?.body.esperadoCentimos).toBe(10000);
    }
    const { rows } = await local.propietario.query<{ total: number }>(
      'select count(*)::int total from cobros where turno_id = $1',
      [turno.body.id],
    );
    expect(rows[0]?.total).toBe(r?.status === 201 ? 1 : 0);
  }
}, 30_000);
