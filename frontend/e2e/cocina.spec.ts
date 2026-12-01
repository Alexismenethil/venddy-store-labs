import { randomUUID } from 'node:crypto';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';
import type { CartaPublica, ConfirmacionDePedido, TableroDeCocina } from '../src/lib/api';
import { confirmarPedido, PERSONAL_DEMOSTRACION } from './ayuda/personal';

const API = `http://localhost:${process.env.PUERTO_API_PRUEBAS ?? '4000'}/api/v1/negocios/cafe-alameda`;
const WEB = `http://cafe-alameda.localhost:${process.env.PUERTO_WEB_PRUEBAS ?? '3000'}`;
const PRODUCTO_DE_COCINA = 'Chapla con pollo deshilachado';

async function sesion(request: APIRequestContext, persona: 'administracion' | 'cocina') {
  const { nombre, pin } = PERSONAL_DEMOSTRACION[persona];
  const acceso = await request.get(`${API}/acceso`);
  expect(acceso.ok()).toBe(true);
  const { personal } = await acceso.json();
  const personalId = personal.find(
    (fila: { nombre: string; id: string }) => fila.nombre === nombre,
  )?.id;
  const inicio = await request.post(`${API}/sesiones`, { data: { personalId, pin } });
  expect(inicio.status()).toBe(201);
  return (await inicio.json()).token as string;
}

async function mesa(request: APIRequestContext) {
  const token = await sesion(request, 'administracion');
  const nombre = `Mesa E2E ${randomUUID().slice(0, 8)}`;
  const alta = await request.post(`${API}/mesas`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { nombre },
  });
  expect(alta.status()).toBe(201);
  return { nombre, token: (await alta.json()).token as string };
}

async function registrarDesdeLaCarta(page: Page, qr: Awaited<ReturnType<typeof mesa>>) {
  await page.goto(`${WEB}/#mesa=${qr.token}`);
  await expect(page.getByText(qr.nombre, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Ver ${PRODUCTO_DE_COCINA}`, exact: true }).click();
  await page
    .getByRole('dialog', { name: PRODUCTO_DE_COCINA })
    .getByRole('button', { name: 'Agregar al pedido' })
    .click();
  await page.getByRole('button', { name: /Ver mi pedido/ }).click();
  await confirmarPedido(page.getByRole('dialog'));
  const [respuesta] = await Promise.all([
    page.waitForResponse(
      (res) => res.url() === `${API}/pedidos` && res.request().method() === 'POST',
    ),
    page.getByRole('button', { name: 'Enviar pedido' }).click(),
  ]);
  const recibido = performance.now();
  expect(respuesta.status()).toBe(201);
  return { pedido: (await respuesta.json()) as ConfirmacionDePedido, recibido };
}

async function abrirCocina(page: Page, request: APIRequestContext) {
  const token = await sesion(request, 'cocina');
  await page.addInitScript((sesion) => {
    sessionStorage.setItem('venddy:sesion:cafe-alameda', JSON.stringify(sesion));
  }, token);
  await page.goto(`${WEB}/personal`);
  await expect(page.getByRole('heading', { name: 'Cocina', exact: true })).toBeVisible();
  return token;
}

test('Comanda nueva en la cocina', async ({ page, request, browser }) => {
  const qr = await mesa(request);
  await abrirCocina(page, request);
  await expect(page.getByText('En vivo', { exact: true })).toBeVisible();
  const cliente = await browser.newPage();
  try {
    const { pedido } = await registrarDesdeLaCarta(cliente, qr);
    const comanda = page.getByRole('article', { name: `Comanda ${pedido.numero}, ${qr.nombre}` });
    await expect(comanda).toBeVisible({ timeout: 5_000 });
    await expect(comanda.getByText(PRODUCTO_DE_COCINA, { exact: true })).toBeVisible();
    await comanda.getByRole('button', { name: /Marcar lista la comanda/ }).click();
    await page.getByRole('button', { name: /^Despacho \(/ }).click();
    const despacho = page.getByRole('dialog', { name: 'Despacho' });
    await despacho.getByRole('button', { name: `Entregar pedido ${pedido.numero}` }).click();
    await expect(despacho.getByText('Entregado', { exact: true }).first()).toBeVisible();
    await expect
      .poll(async () => {
        const res = await request.get(`${API}/pedidos/${pedido.id}`, {
          headers: { Authorization: `Bearer ${pedido.seguimiento}` },
        });
        return (await res.json()).estado;
      })
      .toBe('entregado');
  } finally {
    await cliente.close();
  }
});

test('Comanda perdida visible en 30 s', async ({ page, request }) => {
  test.setTimeout(45_000);
  const qr = await mesa(request);
  const carta = await request.get(`${API}/carta`);
  const { secciones } = (await carta.json()) as CartaPublica;
  const producto = secciones
    .flatMap(({ productos }) => productos)
    .find(({ nombre }) => nombre === PRODUCTO_DE_COCINA);
  const tamano = producto?.tamanos[0];
  if (!producto || !tamano) throw new Error(`Falta ${PRODUCTO_DE_COCINA} en la semilla.`);
  await page.routeWebSocket('**/socket.io/**', (ws) => ws.close());
  await page.route('**/socket.io/**', (ruta) => ruta.abort());
  const primeraLectura = page.waitForResponse((res) => res.url() === `${API}/cocina` && res.ok());
  const token = await abrirCocina(page, request);
  await primeraLectura;

  const confirmacion = await request.post(`${API}/pedidos`, {
    headers: { Authorization: `Bearer ${qr.token}`, 'Idempotency-Key': randomUUID() },
    data: {
      cliente: { nombre: 'Valeria' },
      consumo: 'mesa',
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
  const confirmadoEn = performance.now();
  expect(confirmacion.status()).toBe(201);
  const pedido = (await confirmacion.json()) as ConfirmacionDePedido;
  await expect(page.getByText('Sin canal: relee cada 25 s', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('article', { name: `Comanda ${pedido.numero}, ${qr.nombre}` }),
  ).toBeVisible({ timeout: 30_000 });
  const msVisible = Math.round(performance.now() - confirmadoEn);
  expect(msVisible).toBeLessThanOrEqual(30_000);

  let msAcuse = -1;
  await expect
    .poll(async () => {
      const res = await request.get(`${API}/cocina`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const { comandas } = (await res.json()) as TableroDeCocina;
      const comanda = comandas.find(({ pedidoId }) => pedidoId === pedido.id);
      if (comanda?.vistaEn) msAcuse = Date.parse(comanda.vistaEn) - Date.parse(comanda.creadaEn);
      return msAcuse;
    })
    .toBeGreaterThanOrEqual(0);
  expect(msAcuse).toBeLessThanOrEqual(30_000);
  console.info(`EQ12 pedido ${pedido.numero} visible en ${msVisible} ms, acuse en ${msAcuse} ms`);
});
