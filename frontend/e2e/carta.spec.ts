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
  await expect(nav.getByRole('link', { name: 'Crepes dulces' })).toHaveAttribute(
    'aria-current',
    'true',
  );

  const bebidas = page.getByRole('region', { name: 'Bebidas' });
  await bebidas.evaluate((seccion) => seccion.scrollIntoView({ block: 'start' }));
  await expect(nav.getByRole('link', { name: 'Bebidas' })).toHaveAttribute('aria-current', 'true');
  await expect(nav.getByRole('link', { name: 'Crepes dulces' })).not.toHaveAttribute(
    'aria-current',
  );

  await nav.getByRole('link', { name: 'Helados' }).click();
  await expect(nav.getByRole('link', { name: 'Helados' })).toHaveAttribute('aria-current', 'true');
  await expect(page).toHaveURL(/#seccion-/);
});
