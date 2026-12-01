import { expect, type Page, test } from '@playwright/test';
import { ingresarComo, irA, PERSONAL_DEMOSTRACION } from './ayuda/personal';

async function ingresar(page: Page) {
  await page.goto('/personal');
  await expect(page.getByRole('heading', { name: 'Ingreso del personal' })).toBeVisible();
  await ingresarComo(page, PERSONAL_DEMOSTRACION.administracion);
  await expect(page.getByRole('navigation', { name: 'Secciones principales' })).toBeVisible();
}

test('Ingreso desde la web', async ({ page }) => {
  await ingresar(page);
  await expect(page.getByRole('heading', { name: /, Ana$/ })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Ana, Administración' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /, Ana$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Más', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Todo el panel' })
    .getByRole('button', { name: 'Cerrar sesión' })
    .click();
  await expect(page.getByRole('heading', { name: 'Ingreso del personal' })).toBeVisible();
  await expect(page.getByRole('button', { name: /¿Quién entra\? Ana/ })).toBeVisible();
});

test('Mesa nueva lista para pedir', async ({ page }) => {
  await ingresar(page);
  const nombre = `Terraza 2-${Date.now().toString(36)}`;
  await irA(page, 'Mesas');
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
