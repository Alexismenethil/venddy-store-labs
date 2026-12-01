import { render, screen } from '@testing-library/react';
import { PaletasDeLaGuia } from '@/app/guia-visual/paletas-de-la-guia';
import { consultarPaletas } from '@/lib/api';
import { paletas } from '../ayuda/temas';

jest.mock('@/lib/api', () => ({ consultarPaletas: jest.fn() }));

describe('Paletas desde la API', () => {
  test('muestra las paletas que entrega la API', async () => {
    jest.mocked(consultarPaletas).mockResolvedValue(paletas);

    render(await PaletasDeLaGuia({ previsualizar: jest.fn() }));

    expect(screen.getByRole('region', { name: 'Carbón' })).toBeInTheDocument();
  });

  test('muestra un estado vacío si la API no responde', async () => {
    jest.mocked(consultarPaletas).mockRejectedValue(new Error('ECONNREFUSED'));

    render(await PaletasDeLaGuia({ previsualizar: jest.fn() }));

    expect(
      screen.getByRole('heading', { name: 'No pudimos cargar las paletas' }),
    ).toBeInTheDocument();
  });
});
