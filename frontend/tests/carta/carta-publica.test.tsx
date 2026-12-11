import { fireEvent, render, screen, within } from '@testing-library/react';
import { CartaPublica } from '@/componentes/carta/carta-publica';
import { producto } from '../ayuda/productos';
import { paleta } from '../ayuda/temas';

jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    },
  });
});

test('compone la carta del negocio y da prioridad a una sola foto', () => {
  const { container } = render(
    <CartaPublica
      carta={{
        negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' },
        fotoDeFondo: null,
        platoDePortada: null,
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
  const prioritarias = container.querySelectorAll('img[fetchpriority="high"]');
  expect(prioritarias).toHaveLength(1);
  expect(prioritarias[0]?.closest('#inicio')).not.toBeNull();
  expect(prioritarias[0]).toHaveAttribute('loading', 'eager');
  expect(screen.getByRole('img', { name: 'Primera foto' })).toHaveAttribute('loading', 'lazy');
  expect(screen.getByRole('img', { name: 'Otro producto' })).toHaveAttribute('loading', 'lazy');
});

test('Portada de la carta', () => {
  render(
    <CartaPublica
      carta={{
        negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' },
        fotoDeFondo: null,
        platoDePortada: null,
        tema: paleta('terracota').tema,
        secciones: [
          {
            id: 'crepes',
            nombre: 'Crepes dulces',
            productos: [
              producto({ id: 'sin-foto', nombre: 'Sin foto', foto: null }),
              producto({ id: 'fresa', nombre: 'Crepe de fresa' }),
              producto({ id: 'nutella', nombre: 'Crepe de Nutella' }),
            ],
          },
          {
            id: 'cafes',
            nombre: 'Cafés',
            productos: [producto({ id: 'cafe', nombre: 'Capuchino' })],
          },
          {
            id: 'postres',
            nombre: 'Postres',
            productos: [producto({ id: 'torta', nombre: 'Torta', foto: null })],
          },
        ],
      }}
    />,
  );

  const portada = screen.getByRole('region', { name: 'Dulce Portal' });
  const fotos = portada.querySelectorAll('img');
  expect(fotos).toHaveLength(1);
  expect(fotos[0]).toHaveAttribute('alt', '');
  expect(within(portada).getByText('Crepe de fresa')).toBeVisible();
  expect(within(portada).getByText('Crepes dulces')).toBeVisible();
  expect(within(portada).getByRole('link', { name: 'Ver la carta' })).toHaveAttribute(
    'href',
    '#carta',
  );
});

test('Portada con el plato elegido', () => {
  render(
    <CartaPublica
      carta={{
        negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' },
        fotoDeFondo: null,
        platoDePortada: 'cafe',
        tema: paleta('terracota').tema,
        secciones: [
          {
            id: 'crepes',
            nombre: 'Crepes dulces',
            productos: [producto({ id: 'fresa', nombre: 'Crepe de fresa' })],
          },
          {
            id: 'cafes',
            nombre: 'Cafés',
            productos: [producto({ id: 'cafe', nombre: 'Capuchino' })],
          },
        ],
      }}
    />,
  );

  const portada = screen.getByRole('region', { name: 'Dulce Portal' });
  expect(within(portada).getByText('Capuchino')).toBeVisible();
  expect(within(portada).getByText('Cafés')).toBeVisible();
  expect(within(portada).queryByText('Crepe de fresa')).not.toBeInTheDocument();
});

const cartaConBusqueda = () =>
  render(
    <CartaPublica
      carta={{
        negocio: { nombre: 'Dulce Portal', subdominio: 'dulce-portal' },
        fotoDeFondo: null,
        platoDePortada: null,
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

async function abrirLaBusqueda() {
  cartaConBusqueda();
  fireEvent.click(screen.getByRole('button', { name: 'Buscar en la carta' }));
  return screen.findByRole('searchbox', { name: 'Buscar en la carta' });
}

test('Buscar en la carta', async () => {
  const buscador = await abrirLaBusqueda();
  const hoja = screen.getByRole('dialog', { name: /Qué se te antoja/ });
  expect(within(hoja).getByRole('region', { name: 'O entra a una sección' })).toBeVisible();
  fireEvent.change(buscador, { target: { value: 'FRÉSA' } });
  expect(within(hoja).getByRole('status')).toHaveTextContent('2 productos con «FRÉSA»');
  const resultados = within(hoja).getByRole('region', { name: 'Resultados de la búsqueda' });
  expect(within(resultados).getByRole('button', { name: /^Crepe de fresa/ })).toBeVisible();
  expect(within(resultados).getByRole('button', { name: /^Crepe de Nutella/ })).toBeVisible();
  expect(within(resultados).queryByRole('button', { name: /^Limonada/ })).not.toBeInTheDocument();
  fireEvent.change(buscador, { target: { value: 'limon' } });
  expect(within(hoja).getByRole('status')).toHaveTextContent('1 producto con «limon»');
  fireEvent.keyDown(buscador, { key: 'Escape' });
  expect(buscador).toHaveValue('');
  expect(within(hoja).getByRole('region', { name: 'O entra a una sección' })).toBeVisible();
});

test('Búsqueda sin resultados en la carta', async () => {
  fireEvent.change(await abrirLaBusqueda(), { target: { value: 'pizza' } });
  expect(screen.getByRole('status')).toHaveTextContent('No encontramos «pizza» en la carta.');
  fireEvent.click(screen.getByRole('button', { name: 'Ver la carta completa' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)).toEqual([
    'Crepes dulces',
    'Bebidas',
  ]);
});
