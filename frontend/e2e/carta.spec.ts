import { expect, test } from '@playwright/test';

test('Carta en su subdominio', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Dulce Portal' })).toBeVisible();
  await expect(page.locator('[data-tema]')).toHaveAttribute('data-tema', 'oceano');
  await expect(page.getByRole('button', { name: 'Ver Crepe de fresa' })).toBeVisible();
  await expect(page).toHaveTitle(/Dulce Portal/);

  await page.goto(new URL(page.url()).origin.replace('dulce-portal.', 'cafe-alameda.'));
  await expect(page.getByRole('heading', { level: 1, name: 'Café Alameda' })).toBeVisible();
  await expect(page.locator('[data-tema]')).toHaveAttribute('data-tema', 'carbon');
  await expect(page.getByRole('button', { name: 'Ver Crepe de fresa' })).toHaveCount(0);
});

test('Carta no encontrada', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Falta la URL de la carta.');
  const url = new URL(baseURL);
  url.hostname = 'no-registrado.localhost';
  await page.goto(url.href);
  await expect(page.getByRole('heading', { level: 1, name: 'Carta no encontrada' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
});

test('Sección actual marcada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Secciones de la carta' });
  const pestanas = nav.getByRole('link');
  const primera = pestanas.nth(0);
  const segunda = pestanas.nth(1);
  const tercera = pestanas.nth(2);
  await expect(primera).toHaveAttribute('aria-current', 'true');

  const seccion = page.getByRole('region', {
    name: (await segunda.textContent()) ?? '',
    exact: true,
  });
  await seccion.evaluate((elemento) => elemento.scrollIntoView({ block: 'start' }));
  await expect(segunda).toHaveAttribute('aria-current', 'true');
  await expect(primera).not.toHaveAttribute('aria-current');

  await tercera.click();
  await expect(tercera).toHaveAttribute('aria-current', 'true');
  await expect(page).toHaveURL(/#seccion-/);
});
