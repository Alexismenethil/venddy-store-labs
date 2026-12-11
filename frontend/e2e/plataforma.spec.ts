import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { ingresarComo } from './ayuda/personal';

test('Del alta al primer ingreso del administrador', async ({ page }) => {
  const puerto = process.env.PUERTO_WEB_PRUEBAS ?? '3000';
  const sufijo = randomUUID().slice(0, 8);
  const negocio = `La Esquina ${sufijo}`;
  const subdominio = `la-esquina-${sufijo}`;
  await page.goto(`http://localhost:${puerto}/plataforma`);
  await page.getByRole('button', { name: 'Entrar como Lucía Paredes' }).click();
  await page.getByRole('button', { name: 'Nuevo negocio' }).click();

  const formulario = page.getByRole('dialog', { name: 'Nuevo negocio' });
  await formulario.getByLabel('Nombre del negocio').fill(negocio);
  await expect(formulario.getByLabel('Subdominio')).toHaveValue(subdominio);
  await formulario.getByText('Restaurante', { exact: true }).click();
  await formulario.getByLabel('Nombre de la persona administradora').fill('Rosa');
  await formulario.getByRole('button', { name: 'Crear negocio' }).click();

  const entrega = page.getByRole('dialog', { name: 'Datos para el dueño' });
  const url = `http://${subdominio}.localhost:${puerto}/personal`;
  await expect(entrega.getByRole('link')).toHaveAttribute('href', url);
  await expect(entrega.getByText('Rosa', { exact: true })).toBeVisible();
  const pin = await entrega.getByText(/^\d{6}$/).textContent();
  if (!pin) throw new Error('El alta no mostró el PIN inicial.');

  await entrega.getByRole('link').click();
  await expect(page).toHaveURL(url);
  await ingresarComo(page, { nombre: 'Rosa', pin });
  await expect(page.getByRole('heading', { name: /, Rosa$/ })).toBeVisible();
  await expect(page.getByText(`Así va ${negocio} hoy.`)).toBeVisible();
});
