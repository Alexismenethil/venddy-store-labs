import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { type APIRequestContext, expect, test } from '@playwright/test';
import type { CartaPublica } from '../src/lib/api';
import { PERSONAL_DEMOSTRACION } from './ayuda/personal';

const API = `http://localhost:${process.env.PUERTO_API_PRUEBAS ?? '4000'}/api/v1/negocios/cafe-alameda`;
const WEB = `http://cafe-alameda.localhost:${process.env.PUERTO_WEB_PRUEBAS ?? '3000'}`;
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

async function autenticar(request: APIRequestContext, quien: 'administracion' | 'caja') {
  const { nombre, pin } = PERSONAL_DEMOSTRACION[quien];
  const { personal } = await (await request.get(`${API}/acceso`)).json();
  const personalId = personal.find((fila: { nombre: string }) => fila.nombre === nombre)?.id;
  const inicio = await request.post(`${API}/sesiones`, { data: { personalId, pin } });
  expect(inicio.status()).toBe(201);
  return { Authorization: `Bearer ${(await inicio.json()).token}` };
}

async function cobrarUnPedido(
  request: APIRequestContext,
  administracion: Record<string, string>,
  caja: Record<string, string>,
) {
  const mesa = await request.post(`${API}/mesas`, {
    headers: administracion,
    data: { nombre: `Mesa Reporte ${randomUUID().slice(0, 6)}` },
  });
  expect(mesa.status()).toBe(201);
  const catalogo = (await (await request.get(`${API}/carta`)).json()) as CartaPublica;
  const producto = catalogo.secciones
    .flatMap((seccion) => seccion.productos)
    .find((p) => p.nombre === 'Capuchino');
  const tamano = producto?.tamanos[0];
  if (!producto || !tamano) throw new Error('Falta el capuchino de la semilla.');
  const pedido = await request.post(`${API}/pedidos`, {
    headers: {
      Authorization: `Bearer ${(await mesa.json()).token}`,
      'Idempotency-Key': randomUUID(),
    },
    data: {
      lineas: [
        {
          productoId: producto.id,
          tamanoId: tamano.id,
          cantidad: 1,
          saborIds: [],
          toppingIds: [],
          nota: '',
        },
      ],
    },
  });
  expect(pedido.status()).toBe(201);
  const { id, totalCentimos } = await pedido.json();
  const cobro = await request.post(`${API}/caja/cobros`, {
    headers: { ...caja, 'Idempotency-Key': randomUUID() },
    data: {
      pedidoIds: [id],
      totalCentimos,
      pagos: [{ medio: 'efectivo', montoCentimos: totalCentimos, recibidoCentimos: totalCentimos }],
    },
  });
  expect(cobro.status()).toBe(201);
  return cobro.json();
}

test('Reporte del día desde la web', async ({ page, request }) => {
  const administracion = await autenticar(request, 'administracion');
  const caja = await autenticar(request, 'caja');
  const { turno } = await (await request.get(`${API}/caja/turno`, { headers: caja })).json();
  if (!turno)
    expect(
      (
        await request.post(`${API}/caja/turno`, { headers: caja, data: { fondoCentimos: 10000 } })
      ).status(),
    ).toBe(201);
  try {
    const cobro = await cobrarUnPedido(request, administracion, caja);
    const reporte = await (
      await request.get(`${API}/reportes/ventas?desde=${hoy}&hasta=${hoy}`, {
        headers: administracion,
      })
    ).json();
    expect(reporte.resumen.comprobantes).toBeGreaterThan(0);

    await page.goto(`${WEB}/personal`);
    const { nombre, pin } = PERSONAL_DEMOSTRACION.administracion;
    await page.getByRole('button', { name: nombre, exact: true }).click();
    for (const digito of pin) await page.getByRole('button', { name: digito, exact: true }).click();
    await page.getByRole('button', { name: 'Reportes', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Reportes', exact: true })).toBeVisible();
    await expect(page.getByText('Ventas de hoy', { exact: true })).toBeVisible();
    await expect(page.locator('.reporte-cifra')).toHaveText(/^S\/ [\d,]+\.\d{2}$/);
    const comprobantes = page.locator('dt', { hasText: 'Comprobantes' }).locator('+ dd');
    await expect(async () =>
      expect(Number(await comprobantes.textContent())).toBeGreaterThanOrEqual(
        reporte.resumen.comprobantes,
      ),
    ).toPass();
    await expect(page.getByRole('img', { name: /^Ventas por hora, / })).toBeAttached();

    const [descarga] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Descargar CSV' }).click(),
    ]);
    expect(descarga.suggestedFilename()).toBe(`ventas-cafe-alameda-${hoy}-${hoy}.csv`);
    const csv = await readFile(await descarga.path(), 'utf8');
    expect(csv.split('\r\n')[0]).toContain('fecha,hora,nota,mesa,cajero,total');
    expect(csv).toContain(cobro.numeroDeNota);
  } finally {
    if (!turno) {
      const { turno: abierto } = await (
        await request.get(`${API}/caja/turno`, { headers: caja })
      ).json();
      if (abierto)
        expect(
          (
            await request.post(`${API}/caja/turno/cierre`, {
              headers: caja,
              data: { contadoCentimos: abierto.efectivoEsperadoCentimos },
            })
          ).status(),
        ).toBe(200);
    }
  }
});
