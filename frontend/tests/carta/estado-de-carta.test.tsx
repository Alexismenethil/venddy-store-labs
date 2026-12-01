import { render, screen } from '@testing-library/react';
import { CartaNoDisponible } from '@/app/carta/[subdominio]/carta-no-disponible';
import { leerCarta } from '@/app/carta/[subdominio]/leer-carta';
import { consultarCarta, ErrorDeLaApi } from '@/lib/api';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarCarta: jest.fn(),
}));

test('API sin respuesta', async () => {
  jest.mocked(consultarCarta).mockRejectedValueOnce(new TypeError('Error técnico interno'));
  await expect(leerCarta('dulce-portal')).resolves.toEqual({ estado: 'no-disponible' });
  render(<CartaNoDisponible />);
  expect(screen.getByRole('heading', { name: 'No pudimos cargar la carta' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Reintentar' }).closest('form')).toHaveAttribute(
    'method',
    'get',
  );
  expect(screen.queryByText(/Error técnico/)).not.toBeInTheDocument();
});

test.each([400, 404])('clasifica el %i de la API como carta no encontrada', async (estado) => {
  jest.mocked(consultarCarta).mockRejectedValueOnce(new ErrorDeLaApi(estado));
  await expect(leerCarta('dulce-portal')).resolves.toEqual({ estado: 'no-encontrada' });
});

test.each([429, 500, 503])('permite reintentar después del %i de la API', async (estado) => {
  jest.mocked(consultarCarta).mockRejectedValueOnce(new ErrorDeLaApi(estado));
  await expect(leerCarta('dulce-portal')).resolves.toEqual({ estado: 'no-disponible' });
});
