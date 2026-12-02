import { entornoDeCaja } from '../ayuda/caja-de-prueba';
import { esperarProblema } from '../ayuda/problema';
import { cobroDePrueba, enLima, hoy, moverDias } from '../ayuda/reportes-de-prueba';

const caja = entornoDeCaja();
type Local = Awaited<ReturnType<typeof caja.crear>>;

function reporte(local: Local, desde: string, hasta: string, token = local.tokens.ana) {
  return local.autorizar('get', `/reportes/ventas?desde=${desde}&hasta=${hasta}`, token);
}

test('Ventas de un día', async () => {
  const local = await caja.crear();
  const dia = hoy();
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 3000,
    creadoEn: enLima(dia, '10:00'),
  });
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 2000,
    creadoEn: enLima(dia, '11:00'),
  });
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 1500,
    creadoEn: enLima(moverDias(dia, -1), '12:00'),
  });
  const res = await reporte(local, dia, dia);
  expect(res.status).toBe(200);
  expect(res.body.resumen).toMatchObject({
    ventasCentimos: 5000,
    comprobantes: 2,
    ticketPromedioCentimos: 2500,
  });
  expect(res.headers['cache-control']).toBe('no-store');
});

test('Cobro de medianoche en su día local', async () => {
  const local = await caja.crear();
  const ayer = moverDias(hoy(), -1);
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 1800,
    creadoEn: enLima(ayer, '23:30'),
  });
  expect((await reporte(local, ayer, ayer)).body.resumen.comprobantes).toBe(1);
  expect((await reporte(local, hoy(), hoy())).body.resumen.comprobantes).toBe(0);
  const porHora = (await reporte(local, ayer, ayer)).body.porHora;
  expect(porHora[23]).toEqual({ hora: 23, ventasCentimos: 1800, comprobantes: 1 });
});

test('Día comparado con la semana pasada', async () => {
  const local = await caja.crear();
  const dia = hoy();
  const martes = moverDias(dia, -((new Date(`${dia}T12:00:00Z`).getUTCDay() + 5) % 7));
  const res = await reporte(local, martes, martes);
  expect(res.body.referencia).toMatchObject({
    desde: moverDias(martes, -7),
    hasta: moverDias(martes, -7),
  });
});

test('Semana comparada con la anterior', async () => {
  const local = await caja.crear();
  const dia = hoy();
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 1000,
    creadoEn: enLima(moverDias(dia, -8), '12:00'),
  });
  const res = await reporte(local, moverDias(dia, -6), dia);
  expect(res.body.referencia).toMatchObject({
    desde: moverDias(dia, -13),
    hasta: moverDias(dia, -7),
    ventasCentimos: 1000,
    comprobantes: 1,
  });
  expect(res.body.referencia.variaciones.ventas).toBe(-1);
});

test('Días sin ventas en cero', async () => {
  const local = await caja.crear();
  const dia = hoy();
  for (const fecha of [moverDias(dia, -2), dia])
    await cobroDePrueba(local.propietario, local.negocioId, {
      totalCentimos: 1200,
      creadoEn: enLima(fecha, '13:00'),
    });
  const { porDia } = (await reporte(local, moverDias(dia, -2), dia)).body;
  expect(porDia).toEqual([
    { fecha: moverDias(dia, -2), ventasCentimos: 1200, comprobantes: 1 },
    { fecha: moverDias(dia, -1), ventasCentimos: 0, comprobantes: 0 },
    { fecha: dia, ventasCentimos: 1200, comprobantes: 1 },
  ]);
});

test('Cobro mixto repartido', async () => {
  const local = await caja.crear();
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 5000,
    creadoEn: enLima(hoy(), '12:00'),
    pagos: [
      { medio: 'efectivo', montoCentimos: 3000, recibidoCentimos: 4000 },
      { medio: 'yape', montoCentimos: 2000 },
    ],
  });
  const { mediosDePago } = (await reporte(local, hoy(), hoy())).body;
  expect(mediosDePago).toEqual(
    expect.arrayContaining([
      { medio: 'efectivo', montoCentimos: 3000, cobros: 1 },
      { medio: 'yape', montoCentimos: 2000, cobros: 1 },
      { medio: 'plin', montoCentimos: 0, cobros: 0 },
    ]),
  );
});

test('Unidades retiradas fuera del ranking', async () => {
  const local = await caja.crear();
  expect((await local.abrir()).status).toBe(201);
  const pedido = await local.pedidoTortas(3);
  expect((await local.retirar(pedido.id, 2)).status).toBe(200);
  expect((await local.cobrar([pedido.id], 2400)).status).toBe(201);
  const { productos, resumen } = (await reporte(local, hoy(), hoy())).body;
  expect(productos).toEqual([
    {
      productoId: local.torta,
      nombre: 'Torta de chocolate',
      unidades: 2,
      importeCentimos: 2400,
      foto: null,
    },
  ]);
  expect(resumen.unidades).toBe(2);
});

test('Productos vendidos con su foto', async () => {
  const local = await caja.crear();
  expect((await local.abrir()).status).toBe(201);
  const pedido = await local.pedidoTortas(1);
  const foto = '/demo/productos/torta-de-chocolate.webp';
  await local.propietario.query('UPDATE lineas_de_pedido SET foto = $1 WHERE pedido_id = $2', [
    foto,
    pedido.id,
  ]);
  expect((await local.cobrar([pedido.id], 1200)).status).toBe(201);
  const { productos } = (await reporte(local, hoy(), hoy())).body;
  expect(productos).toEqual([expect.objectContaining({ productoId: local.torta, foto })]);
});

test('Anulados fuera de las ventas', async () => {
  const local = await caja.crear();
  const pedido = await local.pedidoTortas(1);
  expect((await local.anular(pedido.id)).status).toBe(200);
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 3000,
    creadoEn: enLima(hoy(), '12:00'),
  });
  const { resumen, anulados } = (await reporte(local, hoy(), hoy())).body;
  expect(resumen.ventasCentimos).toBe(3000);
  expect(anulados).toEqual({ pedidos: 1, totalCentimos: 1200 });
});

test('Arqueo del turno en el reporte', async () => {
  const local = await caja.crear();
  expect((await local.abrir(10000)).status).toBe(201);
  const esperado = (await local.turno()).body.turno.efectivoEsperadoCentimos;
  expect((await local.cerrar(esperado - 200, 'Faltan dos soles del cambio')).status).toBe(200);
  const { turnos } = (await reporte(local, hoy(), hoy())).body;
  expect(turnos).toEqual([
    expect.objectContaining({
      fondoCentimos: 10000,
      esperadoCentimos: esperado,
      contadoCentimos: esperado - 200,
      diferenciaCentimos: -200,
      cobros: 0,
    }),
  ]);
});

test('CSV que cuadra con el reporte', async () => {
  const local = await caja.crear();
  for (const [total, hora] of [
    [3000, '10:00'],
    [4550, '15:30'],
  ] as const)
    await cobroDePrueba(local.propietario, local.negocioId, {
      totalCentimos: total,
      creadoEn: enLima(hoy(), hora),
    });
  const csv = await local.autorizar(
    'get',
    `/reportes/ventas.csv?desde=${hoy()}&hasta=${hoy()}`,
    local.tokens.ana,
  );
  expect(csv.status).toBe(200);
  expect(csv.headers['content-type']).toBe('text/csv; charset=utf-8');
  expect(csv.headers['content-disposition']).toBe(
    `attachment; filename=ventas-${local.subdominio}-${hoy()}-${hoy()}.csv`,
  );
  const filas = csv.text.replace('﻿', '').trim().split('\r\n').slice(1);
  const totales = filas.map((fila) => Number(fila.split(',')[5]) * 100);
  const { resumen } = (await reporte(local, hoy(), hoy())).body;
  expect(filas).toHaveLength(resumen.comprobantes);
  expect(totales.reduce((a, b) => a + b, 0)).toBe(resumen.ventasCentimos);
});

test('Celda con fórmula neutralizada', async () => {
  const local = await caja.crear();
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 1200,
    creadoEn: enLima(hoy(), '12:00'),
    mesa: '=SUMA(1;2)',
  });
  const csv = await local.autorizar(
    'get',
    `/reportes/ventas.csv?desde=${hoy()}&hasta=${hoy()}`,
    local.tokens.ana,
  );
  expect(csv.text).toContain(",'=SUMA(1;2),");
});

test('Rango invertido', async () => {
  const local = await caja.crear();
  esperarProblema(await reporte(local, hoy(), moverDias(hoy(), -10)), 422, 'rango-no-valido');
});

test('Rango de más de un año', async () => {
  const local = await caja.crear();
  esperarProblema(await reporte(local, moverDias(hoy(), -366), hoy()), 422, 'rango-no-valido');
  expect((await reporte(local, moverDias(hoy(), -365), hoy())).status).toBe(200);
});

test('Reporte sin permiso', async () => {
  const local = await caja.crear();
  esperarProblema(await reporte(local, hoy(), hoy(), local.tokens.luis), 403, 'permiso-denegado');
});

test('Reporte con las ventas de un solo negocio', async () => {
  const local = await caja.crear();
  const otro = await caja.crear();
  await cobroDePrueba(local.propietario, local.negocioId, {
    totalCentimos: 2500,
    creadoEn: enLima(hoy(), '12:00'),
  });
  await cobroDePrueba(otro.propietario, otro.negocioId, {
    totalCentimos: 9900,
    creadoEn: enLima(hoy(), '12:00'),
  });
  expect((await reporte(local, hoy(), hoy())).body.resumen.ventasCentimos).toBe(2500);
  expect((await reporte(otro, hoy(), hoy())).body.resumen.ventasCentimos).toBe(9900);
});
