import { randomUUID } from 'node:crypto';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';
import type { CartaPublica } from '../src/lib/api';
import type { CatalogoAdministrado } from '../src/lib/api-de-catalogo';
import type { ExistenciaControlada } from '../src/lib/api-de-inventario';
import { PERSONAL_DEMOSTRACION } from './ayuda/personal';

const API = `http://localhost:${process.env.PUERTO_API_PRUEBAS ?? '4000'}/api/v1/negocios/cafe-alameda`;
const WEB = `http://cafe-alameda.localhost:${process.env.PUERTO_WEB_PRUEBAS ?? '3000'}`;

async function autenticar(request: APIRequestContext) {
  const { nombre, pin } = PERSONAL_DEMOSTRACION.administracion;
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

async function abrirPanel(page: Page, vista: 'Carta' | 'Stock') {
  const { nombre, pin } = PERSONAL_DEMOSTRACION.administracion;
  await page.goto(`${WEB}/personal`);
  await page.getByRole('button', { name: nombre, exact: true }).click();
  for (const digito of pin) await page.getByRole('button', { name: digito, exact: true }).click();
  await page.getByRole('button', { name: vista, exact: true }).click();
  await expect(page.getByRole('heading', { name: vista, exact: true })).toBeVisible();
}

test('Producto agotado desde la web', async ({ page, request }) => {
  const headers = await autenticar(request);
  const catalogo = (await (
    await request.get(`${API}/catalogo`, { headers })
  ).json()) as CatalogoAdministrado;
  const nombre = `Infusión de prueba ${randomUUID().slice(0, 6)}`;
  const creada = await request.post(`${API}/catalogo/productos`, {
    headers,
    data: {
      nombre,
      seccionId: catalogo.secciones[0]?.id,
      tamanos: [{ nombre: 'Taza', precioCentimos: 800, saboresMaximos: 0 }],
    },
  });
  expect(creada.status()).toBe(201);
  const { id } = await creada.json();

  try {
    const consulta = async () => {
      const carta = (await (await request.get(`${API}/carta`)).json()) as CartaPublica;
      return carta.secciones.flatMap(({ productos }) => productos).find((p) => p.id === id);
    };
    expect((await consulta())?.disponible).toBe(true);
    await abrirPanel(page, 'Carta');
    await page.getByRole('searchbox', { name: 'Buscar producto' }).fill(nombre);
    const boton = page.getByRole('switch', { name: `Disponible: ${nombre}` });
    await expect(boton).toHaveAttribute('aria-checked', 'true');
    const [respuesta] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url() === `${API}/catalogo/productos/${id}` && res.request().method() === 'PATCH',
      ),
      boton.click(),
    ]);
    const desde = performance.now();
    expect(respuesta.status()).toBe(200);
    expect((await consulta())?.disponible).toBe(false);
    const tiempo = performance.now() - desde;
    await test.info().attach('RF-02', {
      contentType: 'application/json',
      body: JSON.stringify({ tiempoMs: tiempo, disponible: false }),
    });
    expect(tiempo).toBeLessThan(20_000);
    await expect(boton).toHaveAttribute('aria-checked', 'false');
  } finally {
    expect((await request.delete(`${API}/catalogo/productos/${id}`, { headers })).status()).toBe(
      204,
    );
  }
});

test('Conteo desde la web', async ({ page, request }) => {
  const headers = await autenticar(request);
  const { existencias } = (await (await request.get(`${API}/inventario`, { headers })).json()) as {
    existencias: ExistenciaControlada[];
  };
  const nombre = 'Shot de espresso';
  const articulo = existencias.find((e) => e.nombre === nombre);
  if (!articulo) throw new Error('Falta el topping de la semilla de Café Alameda.');
  const ruta = `${API}/inventario/${articulo.id}`;
  const nota = `Conteo del turno ${randomUUID().slice(0, 6)}`;
  try {
    await abrirPanel(page, 'Stock');
    await page.getByRole('button', { name: `Ajustar ${nombre}` }).click();
    const hoja = page.getByRole('dialog', { name: nombre });
    await hoja.getByLabel('Cantidad').fill('91');
    await hoja.getByLabel(/Nota/).fill(nota);
    const respuesta = page.waitForResponse((res) => res.url() === `${ruta}/ajustes`);
    await hoja.getByRole('button', { name: 'Confirmar ajuste' }).click();
    expect((await respuesta).status()).toBe(201);
    await expect(page.getByRole('button', { name: `Ajustar ${nombre}` })).toContainText('91');
    await page.getByRole('button', { name: `Historial de ${nombre}` }).click();
    await expect(page.getByRole('dialog').getByText(nota)).toBeVisible();
  } finally {
    const restaurar = await request.post(`${ruta}/ajustes`, {
      headers: { ...headers, 'Idempotency-Key': randomUUID() },
      data: { tipo: 'conteo', cantidad: 100 },
    });
    expect(restaurar.status()).toBe(201);
  }
});
