import { render, screen } from '@testing-library/react';
import { CartaPublica } from '@/componentes/carta/carta-publica';
import { producto } from '../ayuda/productos';
import { paleta } from '../ayuda/temas';

jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

test('compone la carta del negocio y da prioridad a una sola foto', () => {
  const { container } = render(
    <CartaPublica
      carta={{
        negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' },
        fotoDeFondo: null,
        tema: paleta('terracota').tema,
        secciones: [
          {
            id: 'dulces',
            nombre: 'Dulces',
            productos: [
              producto({ id: 'sin-foto', nombre: 'Sin foto', foto: null }),
              producto({ id: 'con-foto', nombre: 'Primera foto' }),
            ],
          },
          {
            id: 'salados',
            nombre: 'Salados',
            productos: [producto({ id: 'salado', nombre: 'Otro producto' })],
          },
        ],
      }}
    />,
  );

  expect(screen.getByRole('heading', { level: 1, name: 'Dulce Portal' })).toBeVisible();
  expect(screen.getByRole('navigation', { name: 'Secciones de la carta' })).toBeVisible();
  expect(screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)).toEqual([
    'Dulces',
    'Salados',
  ]);
  expect(container.querySelector('[data-tema]')).toHaveAttribute('data-tema', 'terracota');
  expect(container.querySelectorAll('img[fetchpriority="high"]')).toHaveLength(1);
  expect(screen.getByRole('img', { name: 'Primera foto' })).toHaveAttribute('loading', 'eager');
  expect(screen.getByRole('img', { name: 'Otro producto' })).toHaveAttribute('loading', 'lazy');
});
