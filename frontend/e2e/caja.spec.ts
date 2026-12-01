import { randomUUID } from 'node:crypto';
import { type APIRequestContext, expect, test } from '@playwright/test';
import type { CartaPublica } from '../src/lib/api';
import { PERSONAL_DEMOSTRACION } from './ayuda/personal';

const API = `http://localhost:${process.env.PUERTO_API_PRUEBAS ?? '4000'}/api/v1/negocios/cafe-alameda`;
const WEB = `http://cafe-alameda.localhost:${process.env.PUERTO_WEB_PRUEBAS ?? '3000'}`;

async function autenticar(request: APIRequestContext, quien: 'administracion' | 'caja') {
  const { nombre, pin } = PERSONAL_DEMOSTRACION[quien];
  const acceso = await request.get(`${API}/acceso`);
  expect(acceso.status()).toBe(200);
  const { personal } = await acceso.json();
  const personalId = personal.find(
    (fila: { nombre: string; id: string }) => fila.nombre === nombre,
  )?.id;
  const inicio = await request.post(`${API}/sesiones`, { data: { personalId, pin } });
  expect(inicio.status()).toBe(201);
  return { Authorization: `Bearer ${(await inicio.json()).token}` };
}

async function prepararCuenta(request: APIRequestContext, headers: Record<string, string>) {
  const nombre = `Mesa Caja ${randomUUID().slice(0, 6)}`;
  const mesa = await request.post(`${API}/mesas`, { headers, data: { nombre } });
  expect(mesa.status()).toBe(201);
  const { token } = await mesa.json();
  const carta = await request.get(`${API}/carta`);
  const catalogo = (await carta.json()) as CartaPublica;
  const producto = catalogo.secciones
    .flatMap((seccion) => seccion.productos)
    .find((p) => p.nombre === 'Capuchino');
  const tamano = producto?.tamanos[0];
  if (!producto || !tamano) throw new Error('Falta el capuchino de la semilla.');
  const res = await request.post(`${API}/pedidos`, {
    headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': randomUUID() },
    data: {
      lineas: [
        {
          productoId: producto.id,
          tamanoId: tamano.id,
          cantidad: 2,
          saborIds: [],
          toppingIds: [],
          nota: '',
        },
      ],
    },
  });
  expect(res.status()).toBe(201);
  return { nombre, pedido: await res.json() };
}

test('Cobro mixto desde la web', async ({ page, request }) => {
  const administracion = await autenticar(request, 'administracion');
  const caja = await autenticar(request, 'caja');
  const estado = await request.get(`${API}/caja/turno`, { headers: caja });
  expect(estado.status()).toBe(200);
  const abrir = !(await estado.json()).turno;
  if (abrir)
    expect(
      (
        await request.post(`${API}/caja/turno`, { headers: caja, data: { fondoCentimos: 10000 } })
      ).status(),
    ).toBe(201);
  try {
    const { nombre, pedido } = await prepararCuenta(request, administracion);
    await page.goto(`${WEB}/personal`);
    const { nombre: nombreDeCaja, pin } = PERSONAL_DEMOSTRACION.caja;
    await page.getByRole('button', { name: nombreDeCaja, exact: true }).click();
    for (const digito of pin) await page.getByRole('button', { name: digito, exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Caja', exact: true })).toBeVisible();
    const tarjeta = page.getByRole('button', { name: `Ver cuenta de ${nombre}` });
    await tarjeta.click();
    await page
      .getByRole('dialog', { name: `Cuenta de ${nombre}` })
      .getByRole('button', { name: 'Cobrar', exact: true })
      .click();
    const hoja = page.getByRole('dialog', { name: `Cobrar a ${nombre}` });
    await hoja.getByRole('button', { name: 'Mixto', exact: true }).click();
    await hoja.getByRole('button', { name: 'Yape', exact: true }).click();
    await hoja.getByLabel('Monto Yape').fill('5.00');
    await hoja.getByRole('button', { name: 'Efectivo', exact: true }).click();
    await hoja.getByRole('button', { name: 'Completar saldo' }).click();
    const [respuesta] = await Promise.all([
      page.waitForResponse(
        (res) => res.url() === `${API}/caja/cobros` && res.request().method() === 'POST',
      ),
      hoja.getByRole('button', { name: 'Confirmar cobro' }).click(),
    ]);
    expect(respuesta.status()).toBe(201);
    const cobro = await respuesta.json();
    expect(cobro.pedidos.map(({ id }: { id: string }) => id)).toEqual([pedido.id]);
    expect(cobro.pagos).toEqual([
      {
        medio: 'efectivo',
        montoCentimos: pedido.totalCentimos - 500,
        recibidoCentimos: pedido.totalCentimos - 500,
      },
      { medio: 'yape', montoCentimos: 500 },
    ]);
    const nota = page.getByRole('dialog', { name: 'Nota de venta' });
    await expect(nota.getByText(cobro.numeroDeNota, { exact: true })).toBeVisible();
    await expect(nota.getByText(/sin validez tributaria/)).toBeVisible();
    await expect(tarjeta).toHaveCount(0);
    await page.emulateMedia({ media: 'print' });
    const papel = page.locator('.nota-de-caja');
    await expect(papel).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Caja', exact: true })).toBeHidden();
    expect((await papel.boundingBox())?.width).toBeCloseTo(302.36, 0);
    await page.emulateMedia({ media: 'screen' });
  } finally {
    if (abrir) {
      const { turno } = await (await request.get(`${API}/caja/turno`, { headers: caja })).json();
      if (turno)
        expect(
          (
            await request.post(`${API}/caja/turno/cierre`, {
              headers: caja,
              data: { contadoCentimos: turno.efectivoEsperadoCentimos },
            })
          ).status(),
        ).toBe(200);
    }
  }
});
