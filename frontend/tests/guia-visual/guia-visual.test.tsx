import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SECCIONES_DE_EJEMPLO } from '@/app/guia-visual/ejemplos';
import { GuiaVisual } from '@/app/guia-visual/guia-visual';
import { Personalizador } from '@/componentes/tema/personalizador';
import { paleta, paletas, vistaPreviaConAjuste } from '../ayuda/temas';

describe('Guía visual navegable', () => {
  test('Paletas en la guía', () => {
    render(<GuiaVisual paletas={paletas} previsualizar={jest.fn()} />);

    expect(paletas).toHaveLength(6);
    for (const { id, nombre, colores } of paletas) {
      const region = screen.getByRole('region', { name: nombre });
      expect(region.closest('[data-tema]')).toHaveAttribute('data-tema', id);
      for (const color of Object.values(colores)) {
        expect(within(region).getAllByText(color).length).toBeGreaterThan(0);
      }
      expect(within(region).getAllByRole('article')).toHaveLength(
        SECCIONES_DE_EJEMPLO[0]?.productos.length ?? 0,
      );
    }
  });

  test('Personalizador con ajustes', async () => {
    const previsualizar = jest.fn().mockResolvedValue(vistaPreviaConAjuste);
    render(
      <Personalizador paletas={paletas} inicial={paleta('venddy')} previsualizar={previsualizar} />,
    );

    fireEvent.change(screen.getByLabelText('Color de fondo'), { target: { value: '#fff8e7' } });
    fireEvent.change(screen.getByLabelText('Color de marca'), { target: { value: '#f5c518' } });
    await userEvent.click(screen.getByRole('button', { name: 'Previsualizar' }));

    expect(previsualizar).toHaveBeenCalledWith(
      expect.objectContaining({
        paleta: 'venddy',
        colores: { fondo: '#FFF8E7', marca: '#F5C518', acento: '#008475' },
      }),
    );
    const ajustes = await screen.findByRole('list', { name: 'Ajustes del sistema' });
    expect(within(ajustes).getByText('Marca como texto')).toBeInTheDocument();
    expect(within(ajustes).getByText('#846900')).toBeInTheDocument();
    const muestra = screen.getByRole('region', { name: 'Vista previa' });
    const tema = muestra.querySelector<HTMLElement>('[data-tema]');
    expect(tema?.style.getPropertyValue('--tema-marca')).toBe('#F5C518');
    expect(tema?.style.getPropertyValue('--tema-marca-texto')).toBe('#846900');
  });

  test('una paleta base reemplaza los colores elegidos', async () => {
    const previsualizar = jest.fn().mockResolvedValue(vistaPreviaConAjuste);
    render(
      <Personalizador paletas={paletas} inicial={paleta('venddy')} previsualizar={previsualizar} />,
    );

    await userEvent.click(screen.getByRole('radio', { name: 'Carbón' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Redonda' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previsualizar' }));

    expect(previsualizar).toHaveBeenCalledWith({
      paleta: 'carbon',
      colores: paleta('carbon').colores,
      tipografia: 'redonda',
      formaDeFoto: 'arco',
      estiloDeFondo: 'liso',
    });
  });

  test('avisa si la vista previa no responde', async () => {
    const previsualizar = jest.fn().mockRejectedValue(new Error('sin conexión'));
    render(
      <Personalizador paletas={paletas} inicial={paleta('venddy')} previsualizar={previsualizar} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Previsualizar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos previsualizar el tema');
  });

  test('cambia de sección en la muestra de carta', async () => {
    render(<GuiaVisual paletas={[paleta('venddy')]} previsualizar={jest.fn()} />);
    const region = screen.getByRole('region', { name: 'Venddy' });

    await userEvent.click(within(region).getByRole('button', { name: 'Bebidas' }));

    expect(within(region).getByRole('heading', { name: 'Bebidas' })).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Bebidas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
