import { expect, type Page, test } from '@playwright/test';
import { PERSONAL_DEMOSTRACION } from './ayuda/personal';

async function ingresar(page: Page) {
  await page.goto('/personal');
  await expect(page.getByRole('heading', { name: 'Ingreso del personal' })).toBeVisible();
  const { nombre, pin } = PERSONAL_DEMOSTRACION.administracion;
  await page.getByRole('button', { name: nombre, exact: true }).click();
  for (const digito of pin) await page.getByRole('button', { name: digito, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
}

test('Ingreso desde la web', async ({ page }) => {
  await ingresar(page);
  await expect(page.getByText('Ana', { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cocina' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Ingreso del personal' })).toBeVisible();
});

test('Mesa nueva lista para pedir', async ({ page }) => {
  await ingresar(page);
  const nombre = `Terraza 2-${Date.now().toString(36)}`;
  await page.getByRole('button', { name: 'Mesas', exact: true }).click();
  await page.getByRole('button', { name: 'Nueva mesa' }).click();
  await page.getByLabel('Nombre de la mesa').fill(nombre);
  await page.getByRole('button', { name: 'Guardar mesa' }).click();
  const hoja = page.getByRole('dialog', { name: 'Código QR de la mesa' });
  await expect(hoja.getByRole('img', { name: `Código QR de ${nombre}` })).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.tarjeta-qr svg')).toBeVisible();
  await expect(page.locator('.qr-de-mesa button').filter({ hasText: 'Imprimir' })).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  const [carta] = await Promise.all([
    page.waitForEvent('popup'),
    hoja.getByRole('link', { name: 'Abrir la carta de esta mesa' }).click(),
  ]);
  await expect(carta.getByText(nombre, { exact: true })).toBeVisible();
  await expect(carta).not.toHaveURL(/#mesa=/);
});
