import { render, screen } from '@testing-library/react';
import { RejillaDeSeccion } from '@/componentes/carta/rejilla-de-seccion';
import { producto } from '../ayuda/productos';

const NOMBRES = ['Crepe de fresa', 'Copa oreo', 'Banana split', 'Torta de chocolate'];

describe('Rejilla de la sección', () => {
  test('Primer producto destacado', () => {
    render(
      <RejillaDeSeccion
        productos={NOMBRES.map((nombre) =>
          producto({ id: nombre, nombre, descripcion: `Así es ${nombre}` }),
        )}
      />,
    );

    const [primera, ...resto] = screen.getAllByRole('listitem');
    expect(primera).toHaveClass('col-span-2', 'lg:col-span-3');
    for (const celda of resto) expect(celda).not.toHaveClass('col-span-2');
    expect(screen.getByText('Así es Crepe de fresa')).toBeInTheDocument();
    for (const nombre of NOMBRES.slice(1)) {
      expect(screen.queryByText(`Así es ${nombre}`)).not.toBeInTheDocument();
    }
  });

  test('Columnas según el ancho', () => {
    render(<RejillaDeSeccion productos={[producto()]} />);

    expect(screen.getByRole('list')).toHaveClass('grid', 'grid-cols-2', 'lg:grid-cols-3');
  });
});
