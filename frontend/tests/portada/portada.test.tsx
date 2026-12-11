import { fireEvent, render, screen, within } from '@testing-library/react';
import Inicio from '@/app/page';
import { IngresoAlNegocio, urlDelPanel } from '@/componentes/portada/ingreso-al-negocio';
import { rutaDeCartaDelNegocio } from '@/lib/subdominio';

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

test('Portada de Venddy Store', () => {
  const { container } = render(<Inicio />);
  expect(
    screen.getByRole('heading', {
      level: 1,
      name: 'Pedidos, cocina y caja para tu negocio de comida.',
    }),
  ).toBeVisible();
  const platos = container.querySelectorAll('[aria-hidden="true"] img[src*="platos"]');
  expect(platos.length).toBeGreaterThan(0);
  for (const plato of platos) expect(plato).toHaveAttribute('alt', '');
  expect(screen.getByRole('button', { name: /Ingresar a mi negocio/ })).toBeVisible();
});

test('Portada sin enlaces a cartas', () => {
  render(<Inicio />);
  const destinos = screen.getAllByRole('link').map((enlace) => enlace.getAttribute('href') ?? '');
  expect(destinos.length).toBeGreaterThan(0);
  for (const destino of destinos) expect(destino).toMatch(/^(#|\/)/);
});

test('Ingreso y carta bajo el dominio raíz cuando se habilitan las rutas por negocio', () => {
  const entorno = jest.replaceProperty(process, 'env', {
    ...process.env,
    NEXT_PUBLIC_NEGOCIOS_POR_RUTA: '1',
  });
  try {
    expect(urlDelPanel('dulce-portal', { protocol: 'https:', host: 'venddy.store' })).toBe(
      'https://venddy.store/personal/dulce-portal',
    );
    expect(rutaDeCartaDelNegocio('dulce-portal')).toBe('/carta/dulce-portal');
  } finally {
    entorno.restore();
  }
});

test('Ingreso al negocio desde la portada', () => {
  expect(urlDelPanel('dulce-portal', { protocol: 'http:', host: 'localhost:3000' })).toBe(
    'http://dulce-portal.localhost:3000/personal',
  );
  expect(urlDelPanel('mi-cafe', { protocol: 'https:', host: 'www.venddy.store' })).toBe(
    'https://mi-cafe.venddy.store/personal',
  );
  render(<Inicio />);
  fireEvent.click(screen.getByRole('button', { name: /Ingresar a mi negocio/ }));
  const dialogo = screen.getByRole('dialog', { name: 'Tu negocio en Venddy' });
  expect(within(dialogo).getByLabelText('Ingresa a tu negocio')).toHaveFocus();
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar' }));
  expect(dialogo).not.toHaveAttribute('open');

  const ir = jest.fn();
  const { container } = render(<IngresoAlNegocio alIr={ir} />);
  const formulario = within(container);
  const campo = formulario.getByLabelText('Ingresa a tu negocio');
  fireEvent.change(campo, { target: { value: 'Mi Café' } });
  fireEvent.click(formulario.getByRole('button', { name: 'Entrar' }));
  expect(formulario.getByRole('alert')).toHaveTextContent('Usa solo letras minúsculas');
  expect(ir).not.toHaveBeenCalled();
  fireEvent.change(campo, { target: { value: 'Dulce-Portal ' } });
  fireEvent.click(formulario.getByRole('button', { name: 'Entrar' }));
  expect(ir).toHaveBeenCalledWith(`http://dulce-portal.${window.location.host}/personal`);
});
