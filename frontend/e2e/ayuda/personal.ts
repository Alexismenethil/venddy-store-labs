import { expect, type Locator, type Page } from '@playwright/test';

// Credenciales ficticias para los recorridos contra la semilla local.
export const PERSONAL_DEMOSTRACION = {
  administracion: { nombre: 'Ana', pin: '384726' },
  cocina: { nombre: 'María', pin: '653018' },
  caja: { nombre: 'Luis', pin: '298415' },
  barra: { nombre: 'Jorge', pin: '417263' },
} as const;

export async function ingresarComo(page: Page, { nombre, pin }: { nombre: string; pin: string }) {
  await page.getByRole('button', { name: /¿Quién entra\?/ }).click();
  await page.getByRole('option', { name: nombre, exact: true }).click();
  for (const digito of pin) await page.getByRole('button', { name: digito, exact: true }).click();
}

export async function irA(page: Page, seccion: string) {
  const barra = page.getByRole('navigation', { name: 'Secciones principales' });
  const directa = barra.getByRole('button', { name: seccion, exact: true });
  if (await directa.isVisible()) {
    await directa.click();
    return;
  }
  await barra.getByRole('button', { name: 'Más', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Todo el panel' })
    .getByRole('button', { name: seccion, exact: true })
    .click();
}

export async function confirmarPedido(hoja: Locator, nombre = 'Valeria') {
  await hoja.getByRole('button', { name: 'Continuar' }).click();
  const campo = hoja.getByLabel('Tu nombre');
  if (await campo.isVisible()) await campo.fill(nombre);
  await expect(hoja.getByRole('heading', { name: '¿A nombre de quién?' })).toBeVisible();
}
