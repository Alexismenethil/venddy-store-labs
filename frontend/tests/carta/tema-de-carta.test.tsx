import { render, screen } from '@testing-library/react';
import { TarjetaDeProducto } from '@/componentes/carta/tarjeta-de-producto';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import { producto } from '../ayuda/productos';
import { aGuiones, paleta } from '../ayuda/temas';

const COLOR_FIJO = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|okl(ch|ab)\(|color-mix\(/i;
const CLASE_CON_COLOR_FIJO = /-\[(#|rgb|hsl|okl|color)/i;

describe('Tema aplicado por variables', () => {
  test('Mismo componente con dos temas', () => {
    const temas = [paleta('venddy').tema, paleta('carbon').tema];
    render(
      temas.map((tema) => (
        <TemaDeCarta key={tema.paleta} tema={tema}>
          <TarjetaDeProducto producto={producto()} />
        </TemaDeCarta>
      )),
    );

    const tarjetas = screen.getAllByRole('article');
    const declaradas = tarjetas.map((tarjeta) => {
      const estilo = tarjeta.closest<HTMLElement>('[data-tema]')?.style;
      return Object.fromEntries(
        Object.keys(temas[0]?.colores ?? {}).map((rol) => [
          rol,
          estilo?.getPropertyValue(`--tema-${aGuiones(rol)}`),
        ]),
      );
    });
    expect(declaradas).toEqual(temas.map(({ colores }) => colores));

    for (const elemento of tarjetas.flatMap((tarjeta) => [
      tarjeta,
      ...tarjeta.querySelectorAll('*'),
    ])) {
      expect(elemento.getAttribute('style') ?? '').not.toMatch(COLOR_FIJO);
      expect(elemento.getAttribute('class') ?? '').not.toMatch(CLASE_CON_COLOR_FIJO);
    }
  });

  test('aplica la tipografía, el grano del papel y el velo de la foto', () => {
    const { tema } = paleta('venddy');
    render(
      <>
        <TemaDeCarta
          tema={{
            ...tema,
            estiloDeFondo: 'papel',
            grano: { ...tema.grano, opacidad: 0.04 },
            tipografia: { id: 'redonda', display: 'Fredoka', texto: 'Nunito' },
          }}
        >
          <p>Papel</p>
        </TemaDeCarta>
        <TemaDeCarta
          tema={{
            ...tema,
            estiloDeFondo: 'foto',
            grano: { ...tema.grano, opacidad: 0 },
            velo: 0.82,
          }}
          fotoDeFondo="/demo/productos/capuchino.webp"
        >
          <p>Foto</p>
        </TemaDeCarta>
      </>,
    );

    const papel = screen.getByText('Papel').closest<HTMLElement>('[data-tema]');
    const foto = screen.getByText('Foto').closest<HTMLElement>('[data-tema]');
    expect(papel?.style.getPropertyValue('--tema-display')).toBe('var(--fuente-fredoka)');
    expect(papel?.style.getPropertyValue('--tema-texto')).toBe('var(--fuente-nunito)');
    expect(papel?.style.getPropertyValue('--tema-grano')).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(foto?.style.getPropertyValue('--tema-grano')).toBe('none');
    expect(foto?.style.getPropertyValue('--tema-velo')).toBe('0.82');
    expect(foto?.querySelector('img')).toHaveAttribute('alt', '');
  });
});
