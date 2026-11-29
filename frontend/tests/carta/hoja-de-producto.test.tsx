import { render, screen, within } from '@testing-library/react';
import { HojaDeProducto } from '@/componentes/carta/hoja-de-producto';
import { producto, tamano } from '../ayuda/productos';

test('Hoja con variantes', () => {
  const mostrar = jest.fn();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: mostrar,
  });
  const copa = producto({
    nombre: 'Copa Oreo',
    descripcion: 'Helado con galletas.',
    tamanos: [
      { ...tamano(900), nombre: 'Pequeña' },
      { ...tamano(1300), nombre: 'Mediana', saboresMaximos: 2 },
      { ...tamano(1700), nombre: 'Grande', saboresMaximos: 3 },
    ],
    sabores: ['Oreo', 'Fresa', 'Chocolate', 'Vainilla', 'Café'].map((nombre) => ({
      id: nombre,
      nombre,
      foto: null,
      disponible: true,
    })),
    toppings: [
      { id: 'crema', nombre: 'Crema', precioCentimos: 0, incluido: true, disponible: true },
      { id: 'galleta', nombre: 'Galleta', precioCentimos: 200, incluido: false, disponible: true },
    ],
  });
  const { container } = render(<HojaDeProducto producto={copa} alCerrar={jest.fn()} />);
  const hoja = within(container.querySelector('dialog') as HTMLDialogElement);
  expect(mostrar).toHaveBeenCalledTimes(1);
  expect(hoja.getByText('Helado con galletas.')).toBeInTheDocument();
  for (const texto of [
    'Pequeña',
    'Mediana',
    'Grande',
    'S/ 9.00',
    'S/ 13.00',
    'S/ 17.00',
    'Hasta 1 sabor',
    'Hasta 2 sabores',
    'Hasta 3 sabores',
    'Incluido',
    'S/ 2.00',
    'Disponible',
  ]) {
    expect(hoja.getByText(texto)).toBeInTheDocument();
  }
  for (const { nombre } of copa.sabores) expect(hoja.getByText(nombre)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cerrar producto', hidden: true })).toBeInTheDocument();
});
