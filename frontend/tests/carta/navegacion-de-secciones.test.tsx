import { render, screen } from '@testing-library/react';
import { NavegacionDeSecciones } from '@/componentes/carta/navegacion-de-secciones';
import { producto } from '../ayuda/productos';

test('Enlace a cada sección', () => {
  const secciones = ['Crepes dulces', 'Helados', 'Salados', 'Bebidas'].map((nombre, indice) => ({
    id: String(indice),
    nombre,
    productos: [producto(indice === 0 ? {} : { foto: null })],
  }));
  render(<NavegacionDeSecciones secciones={secciones} />);

  const enlaces = screen.getAllByRole('link');
  expect(enlaces.map((enlace) => enlace.textContent)).toEqual(
    secciones.map(({ nombre }) => nombre),
  );
  expect(enlaces.map((enlace) => enlace.getAttribute('href'))).toEqual(
    secciones.map(({ id }) => `#seccion-${id}`),
  );
  expect(enlaces[0]).toHaveAttribute('aria-current', 'true');
  expect(enlaces[1]).not.toHaveAttribute('aria-current');
  expect(enlaces[0]?.querySelector('img')).toHaveAttribute('alt', '');
});
