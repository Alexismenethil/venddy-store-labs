import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PestanaDeSeccion } from '@/componentes/carta/pestana-de-seccion';

describe('Accesibilidad básica', () => {
  test('Área táctil mínima', () => {
    render(
      <PestanaDeSeccion activa={false} onSeleccionar={() => undefined}>
        Bebidas
      </PestanaDeSeccion>,
    );

    expect(screen.getByRole('button', { name: 'Bebidas' })).toHaveClass(
      'min-h-11',
      'min-w-11',
      'focus-visible:outline-2',
      'focus-visible:outline-acento',
    );
  });

  test('indica la sección activa y avisa al elegir otra', async () => {
    const onSeleccionar = jest.fn();
    render(
      <>
        <PestanaDeSeccion activa onSeleccionar={() => undefined}>
          Dulces
        </PestanaDeSeccion>
        <PestanaDeSeccion activa={false} onSeleccionar={onSeleccionar}>
          Bebidas
        </PestanaDeSeccion>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Dulces' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Bebidas' }));
    expect(onSeleccionar).toHaveBeenCalledTimes(1);
  });
});
