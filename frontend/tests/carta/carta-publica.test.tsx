import { fireEvent, render, screen, within } from '@testing-library/react';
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

const cartaConBusqueda = () =>
  render(
    <CartaPublica
      carta={{
        negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' },
        fotoDeFondo: null,
        tema: paleta('terracota').tema,
        secciones: [
          {
            id: 'crepes',
            nombre: 'Crepes dulces',
            productos: [
              producto({ id: 'fresa', nombre: 'Crepe de fresa', descripcion: 'Masa rosada.' }),
              producto({ id: 'nutella', nombre: 'Crepe de Nutella', descripcion: 'Con fresas.' }),
            ],
          },
          {
            id: 'bebidas',
            nombre: 'Bebidas',
            productos: [
              producto({ id: 'limon', nombre: 'Limonada', descripcion: 'Limón y menta.' }),
            ],
          },
        ],
      }}
    />,
  );

test('Buscar en la carta', () => {
  cartaConBusqueda();
  const buscador = screen.getByRole('searchbox', { name: 'Buscar en la carta' });
  fireEvent.change(buscador, { target: { value: 'FRÉSA' } });
  expect(screen.getByRole('status')).toHaveTextContent('2 productos con «FRÉSA»');
  const resultados = screen.getByRole('region', { name: 'Resultados de la búsqueda' });
  expect(within(resultados).getByRole('img', { name: 'Crepe de fresa' })).toBeVisible();
  expect(within(resultados).getByRole('img', { name: 'Crepe de Nutella' })).toBeVisible();
  expect(screen.queryByRole('img', { name: 'Limonada' })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('navigation', { name: 'Secciones de la carta' }),
  ).not.toBeInTheDocument();
  fireEvent.change(buscador, { target: { value: 'limon' } });
  expect(screen.getByRole('status')).toHaveTextContent('1 producto con «limon»');
  fireEvent.keyDown(buscador, { key: 'Escape' });
  expect(buscador).toHaveValue('');
  expect(screen.getByRole('navigation', { name: 'Secciones de la carta' })).toBeVisible();
});

test('Búsqueda sin resultados en la carta', () => {
  cartaConBusqueda();
  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar en la carta' }), {
    target: { value: 'pizza' },
  });
  expect(screen.getByRole('status')).toHaveTextContent('No encontramos «pizza» en la carta.');
  fireEvent.click(screen.getByRole('button', { name: 'Ver la carta completa' }));
  expect(screen.getByRole('searchbox', { name: 'Buscar en la carta' })).toHaveValue('');
  expect(screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)).toEqual([
    'Crepes dulces',
    'Bebidas',
  ]);
});
