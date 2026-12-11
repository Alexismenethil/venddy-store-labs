import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  ]) {
    expect(hoja.getAllByText(texto)[0]).toBeInTheDocument();
  }
  expect(hoja.queryByText('Disponible')).not.toBeInTheDocument();
  for (const { nombre } of copa.sabores) expect(hoja.getByText(nombre)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cerrar producto', hidden: true })).toBeInTheDocument();
});

const copaConSabores = producto({
  nombre: 'Copa Oreo',
  tamanos: [{ ...tamano(1300), nombre: '2 sabores', saboresMaximos: 2 }],
  sabores: ['Fresa', 'Lúcuma', 'Vainilla'].map((nombre) => ({
    id: nombre,
    nombre,
    foto: null,
    disponible: true,
  })),
  toppings: [
    { id: 'fudge', nombre: 'Fudge', precioCentimos: 200, incluido: false, disponible: true },
  ],
});

test('Total de la hoja', async () => {
  const usuario = userEvent.setup();
  render(<HojaDeProducto producto={copaConSabores} alCerrar={jest.fn()} alAgregar={jest.fn()} />);
  for (const nombre of ['Fresa', 'Lúcuma', /Fudge/]) {
    await usuario.click(screen.getByRole('checkbox', { name: nombre, hidden: true }));
  }
  await usuario.click(screen.getByRole('button', { name: 'Aumentar cantidad', hidden: true }));
  expect(screen.getByText('S/ 30.00')).toBeInTheDocument();
});

test('Sabores requeridos', async () => {
  const usuario = userEvent.setup();
  render(<HojaDeProducto producto={copaConSabores} alCerrar={jest.fn()} alAgregar={jest.fn()} />);
  const boton = screen.getByRole('button', { name: 'Agregar al pedido', hidden: true });
  expect(boton).toBeDisabled();
  await usuario.click(screen.getByRole('checkbox', { name: 'Fresa', hidden: true }));
  await usuario.click(screen.getByRole('checkbox', { name: 'Lúcuma', hidden: true }));
  expect(boton).toBeEnabled();
  expect(screen.getByRole('checkbox', { name: 'Vainilla', hidden: true })).toBeDisabled();
});

test('Un solo tamaño sin selector', () => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: jest.fn(),
  });
  const tajada = producto({
    nombre: 'Red velvet',
    tamanos: [{ ...tamano(1200), nombre: 'Tajada' }],
  });
  const { container } = render(<HojaDeProducto producto={tajada} alCerrar={jest.fn()} />);
  const hoja = within(container.querySelector('dialog') as HTMLDialogElement);
  expect(hoja.queryByRole('heading', { name: 'Tamaños' })).not.toBeInTheDocument();
  expect(hoja.queryByText('Tajada')).not.toBeInTheDocument();
  expect(hoja.queryByText('Disponible')).not.toBeInTheDocument();
});
