import { render, screen } from '@testing-library/react';
import { FotoDeProducto } from '@/componentes/carta/foto-de-producto';
import { formatearSoles } from '@/componentes/carta/precio';
import { TarjetaDeProducto } from '@/componentes/carta/tarjeta-de-producto';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import type { FormaDeFoto } from '@/lib/api';
import { producto } from '../ayuda/productos';
import { paleta } from '../ayuda/temas';

describe('Tarjeta de producto', () => {
  test('Precio en soles', () => {
    render(<TarjetaDeProducto producto={producto({ precioCentimos: 1250 })} />);

    expect(screen.getByText('S/ 12.50')).toBeInTheDocument();
  });

  test('formatea los céntimos sin errores de redondeo', () => {
    expect([5, 1005, 1999, 100000].map(formatearSoles)).toEqual([
      'S/ 0.05',
      'S/ 10.05',
      'S/ 19.99',
      'S/ 1000.00',
    ]);
  });

  test('Forma de foto del tema', () => {
    const formas: [FormaDeFoto, string][] = [
      ['arco', '9999px 9999px 0 0'],
      ['redondeada', '1.5rem'],
      ['recta', '0'],
    ];

    for (const [formaDeFoto, radio] of formas) {
      const { unmount } = render(
        <TemaDeCarta tema={{ ...paleta('venddy').tema, formaDeFoto }}>
          <FotoDeProducto nombre="Crepe de fresa" foto="/demo/productos/crepe-de-fresa.webp" />
        </TemaDeCarta>,
      );

      const marco = screen.getByRole('img', { name: 'Crepe de fresa' }).parentElement;
      expect(marco).toHaveClass('rounded-foto');
      expect(
        marco?.closest<HTMLElement>('[data-tema]')?.style.getPropertyValue('--tema-radio-foto'),
      ).toBe(radio);
      unmount();
    }
  });

  test('muestra el nombre con la tipografía display', () => {
    render(<TarjetaDeProducto producto={producto()} />);

    expect(screen.getByRole('heading', { name: 'Crepe de fresa' })).toHaveClass('font-display');
  });
});

describe('Producto sin foto', () => {
  test('Respaldo con inicial', () => {
    const { container } = render(
      <TarjetaDeProducto producto={producto({ nombre: 'Ají de gallina', foto: undefined })} />,
    );

    expect(screen.getByText('A')).toHaveClass('bg-marca', 'text-sobre-marca');
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('Producto agotado', () => {
  test('Agotado visible', () => {
    render(
      <TarjetaDeProducto
        producto={producto({ nombre: 'Torta de chocolate', disponible: false })}
      />,
    );

    const tarjeta = screen.getByRole('article', { name: 'Torta de chocolate Agotado' });
    expect(screen.getByText('Agotado')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Torta de chocolate' })).toHaveClass('grayscale');
    for (const elemento of [tarjeta, ...tarjeta.querySelectorAll('*')]) {
      expect(elemento.getAttribute('class') ?? '').not.toMatch(/\bopacity-/);
    }
  });
});
