import { expect, type Page, test } from '@playwright/test';
import { MESA_4_DE_DEMOSTRACION } from './ayuda/mesas';

async function abrirPorQR(page: Page) {
  await page.goto(`/#mesa=${MESA_4_DE_DEMOSTRACION}`);
  await expect(page.getByText('Mesa 4', { exact: true })).toBeVisible();
}

async function agregarCrepe(page: Page) {
  await page.getByRole('button', { name: 'Ver Crepe de fresa', exact: true }).click();
  const producto = page.getByRole('dialog', { name: 'Crepe de fresa' });
  await producto.getByRole('button', { name: 'Agregar al pedido' }).click();
  await expect(producto).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Ver mi pedido/ })).toBeVisible();
}

async function revisar(page: Page) {
  await page.getByRole('button', { name: /Ver mi pedido/ }).click();
  const hoja = page.getByRole('dialog', { name: 'Tu pedido' });
  await expect(hoja).toBeVisible();
  return hoja;
}

test('Mesa desde el código QR', async ({ page }) => {
  await abrirPorQR(page);
  await expect(page).not.toHaveURL(/#mesa=/);
  await page.reload();
  await expect(page.getByText('Mesa 4', { exact: true })).toBeVisible();
});

test('Código QR no válido', async ({ page }) => {
  await page.goto(`/#mesa=${'0'.repeat(43)}`);
  await expect(
    page.getByText('El código QR ya no es válido. Pide uno nuevo al personal.'),
  ).toBeVisible();
});

test('Pedido conservado al recargar', async ({ page }) => {
  await page.goto('/');
  await agregarCrepe(page);
  await page.reload();
  const barra = page.getByRole('button', { name: /Ver mi pedido/ });
  await expect(barra).toContainText('1 producto');
  await expect(barra).toContainText('S/ 16.00');
});

test('Reintento tras perder la respuesta', async ({ page }) => {
  await abrirPorQR(page);
  await agregarCrepe(page);
  const hoja = await revisar(page);
  const intentos: { clave: string | undefined; estado: number; numero: number; id: string }[] = [];
  await page.route('**/api/v1/negocios/dulce-portal/pedidos', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    const respuesta = await route.fetch();
    const { numero, id } = await respuesta.json();
    intentos.push({
      clave: route.request().headers()['idempotency-key'],
      estado: respuesta.status(),
      numero,
      id,
    });
    if (intentos.length === 1) await route.abort('failed');
    else await route.fulfill({ response: respuesta });
  });
  await hoja.getByRole('button', { name: 'Enviar pedido' }).click();
  const reintentar = hoja.getByRole('button', { name: 'Reintentar' });
  await reintentar.click();
  await expect(hoja.getByText(/Pedido N.º \d+ recibido/)).toBeVisible();
  const [primero, segundo] = intentos;
  expect(primero?.estado).toBe(201);
  expect(segundo).toEqual({ ...primero, estado: 200 });
  await expect(hoja.getByText(`Pedido N.º ${primero?.numero} recibido`)).toBeVisible();
});

test('Estado recuperado al recargar', async ({ page }) => {
  await abrirPorQR(page);
  await agregarCrepe(page);
  const hoja = await revisar(page);
  await hoja.getByRole('button', { name: 'Enviar pedido' }).click();
  const confirmacion = hoja.getByText(/Pedido N.º \d+ recibido/);
  await expect(confirmacion).toBeVisible();
  const numero = (await confirmacion.textContent())?.match(/\d+/)?.[0];
  await page.reload();
  await page.getByRole('button', { name: 'Mis pedidos' }).click();
  const seguimiento = page.getByRole('region', { name: 'Mis pedidos' });
  await expect(seguimiento.getByText(`Pedido N.º ${numero}`)).toBeVisible();
  await expect(seguimiento.getByText('Recibido', { exact: true })).toBeVisible();
});
