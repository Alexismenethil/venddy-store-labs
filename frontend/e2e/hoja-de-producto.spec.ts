import { expect, type Page, test } from '@playwright/test';

async function elegirCopa(page: Page) {
  const tarjeta = page.getByRole('button', { name: 'Ver Copa Oreo' });
  await tarjeta.scrollIntoViewIfNeeded();
  await tarjeta.click();
  const hoja = page.getByRole('dialog', { name: 'Copa Oreo' });
  await expect(hoja).toBeVisible();
  await expect(page).toHaveURL(/[?&]producto=[a-f0-9-]{36}/);
  return { hoja, tarjeta };
}

test('Cerrar la hoja con Escape', async ({ page }) => {
  await page.goto('/');
  const { hoja, tarjeta } = await elegirCopa(page);
  await expect(hoja.getByRole('heading', { name: 'Tamaños' })).toBeVisible();
  await expect(hoja.getByRole('heading', { name: 'Sabores' })).toBeVisible();
  await expect(hoja.getByRole('heading', { name: 'Toppings' })).toBeVisible();
  await expect(hoja.getByRole('button', { name: 'Cerrar producto' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(hoja).not.toBeVisible();
  await expect(page).not.toHaveURL(/producto=/);
  await expect(tarjeta).toBeFocused();
});

test('Atrás cierra la hoja', async ({ page }) => {
  await page.goto('/?origen=qr');
  const { hoja, tarjeta } = await elegirCopa(page);
  const posicion = await page.evaluate(() => window.scrollY);
  await page.goBack();

  await expect(hoja).not.toBeVisible();
  await expect(page).toHaveURL(/\?origen=qr$/);
  await expect(tarjeta).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(posicion, 0);
});

test('Hoja desde un enlace', async ({ page }) => {
  await page.goto('/');
  const tarjeta = page.getByRole('button', { name: 'Ver Copa Oreo' });
  const id = (await tarjeta.getAttribute('id'))?.replace('ver-producto-', '');
  expect(id).toMatch(/^[a-f0-9-]{36}$/);

  await page.goto(`/?origen=qr&producto=${id}`);
  const hoja = page.getByRole('dialog', { name: 'Copa Oreo' });
  await expect(hoja).toBeVisible();
  await hoja.getByRole('button', { name: 'Cerrar producto' }).click();
  await expect(hoja).not.toBeVisible();
  await expect(page).toHaveURL(/\?origen=qr$/);
  await expect(tarjeta).toBeFocused();
});
