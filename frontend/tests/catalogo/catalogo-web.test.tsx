import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DisenoDelNegocio } from '@/componentes/catalogo/apariencia-de-la-carta';
import { CatalogoDelNegocio } from '@/componentes/catalogo/catalogo-del-negocio';
import { consultarPaletas, previsualizarTema } from '@/lib/api';
import {
  type CatalogoAdministrado,
  consultarCatalogo,
  crearProducto,
  editarProducto,
  guardarPlatoDePortada,
  guardarTema,
  ordenarCatalogo,
} from '@/lib/api-de-catalogo';
import { activarExistencia } from '@/lib/api-de-inventario';
import { ErrorDeLaApi } from '@/lib/cliente-http';
import { paleta, paletas } from '../ayuda/temas';

jest.mock('@/lib/api-de-catalogo');
jest.mock('@/lib/api-de-inventario');
jest.mock('@/lib/api');
jest.mock('@/componentes/personal/sesion-del-personal', () => ({
  useSesionDelPersonal: () => ({ subdominio: 'dulce-portal', ejecutar }),
  mensajeDelPersonal: (error: Error) => error.message,
}));

const ejecutar = (peticion: (token: string) => unknown) => peticion('token-admin');
const torta = {
  id: 'torta',
  nombre: 'Torta de chocolate',
  seccionId: 'a',
  descripcion: null,
  version: 3,
  orden: 0,
  disponible: true,
  visible: true,
  tamanos: [
    { id: 's1', nombre: 'Tajada', precioCentimos: 1200, saboresMaximos: 0, disponible: true },
  ],
  saborIds: [],
  toppings: [],
  stock: null,
  foto: null,
};
const datos: CatalogoAdministrado = {
  secciones: [
    { id: 'a', nombre: 'Dulces', orden: 0, visible: true, productos: [torta] },
    { id: 'b', nombre: 'Bebidas', orden: 1, visible: true, productos: [] },
  ],
  sabores: [],
  toppings: [],
  apariencia: {
    tema: paleta('venddy').tema,
    ajustes: [],
    preferencias: {},
    fotoDeFondo: null,
    platoDePortada: null,
  },
};

beforeAll(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value() {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value() {
        this.open = false;
      },
    },
  });
});
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(consultarCatalogo).mockResolvedValue(datos);
  jest.mocked(consultarPaletas).mockResolvedValue(paletas);
  jest.mocked(previsualizarTema).mockResolvedValue({ tema: paleta('oceano').tema, ajustes: [] });
  jest.mocked(crearProducto).mockResolvedValue({ ...torta, id: 'nuevo' });
  jest.mocked(editarProducto).mockResolvedValue({ ...torta, version: 4 });
});

test('Sección movida desde la web', async () => {
  render(<CatalogoDelNegocio />);
  fireEvent.click(await screen.findByRole('button', { name: 'Subir Bebidas' }));
  await waitFor(() =>
    expect(ordenarCatalogo).toHaveBeenCalledWith(
      'dulce-portal',
      'token-admin',
      ['b', 'a'],
      undefined,
    ),
  );
});

test('Producto nuevo desde la web', async () => {
  render(<CatalogoDelNegocio />);
  fireEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }));
  fireEvent.change(screen.getByLabelText('Nombre del producto'), { target: { value: 'Limonada' } });
  fireEvent.change(screen.getByLabelText('Nombre del tamaño 1'), { target: { value: 'Jarra' } });
  fireEvent.change(screen.getByLabelText('Precio del tamaño 1'), { target: { value: '8,75' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
  await waitFor(() =>
    expect(crearProducto).toHaveBeenCalledWith(
      'dulce-portal',
      'token-admin',
      expect.objectContaining({
        nombre: 'Limonada',
        tamanos: [expect.objectContaining({ nombre: 'Jarra', precioCentimos: 875 })],
      }),
    ),
  );
});

test('Producto cambiado en otra pantalla', async () => {
  jest.mocked(editarProducto).mockRejectedValue(
    new ErrorDeLaApi(409, {
      status: 409,
      codigo: 'producto-cambiado',
      title: 'Producto cambiado',
      type: 'https://venddy.store/problemas/producto-cambiado',
      idSolicitud: 'prueba',
    }),
  );
  render(<CatalogoDelNegocio />);
  fireEvent.click(await screen.findByRole('button', { name: 'Editar Torta de chocolate' }));
  fireEvent.change(screen.getByLabelText('Nombre del producto'), {
    target: { value: 'Torta artesanal' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
  expect(await screen.findByRole('button', { name: 'Recargar producto' })).toBeVisible();
  expect(screen.getByLabelText('Nombre del producto')).toHaveValue('Torta artesanal');
});

test('Stock activado desde el editor', async () => {
  render(<CatalogoDelNegocio />);
  fireEvent.click(await screen.findByRole('button', { name: 'Editar Torta de chocolate' }));
  fireEvent.click(screen.getByLabelText('Controlar stock'));
  fireEvent.change(screen.getByLabelText('Cantidad inicial'), { target: { value: '15' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
  await waitFor(() =>
    expect(activarExistencia).toHaveBeenCalledWith('dulce-portal', 'token-admin', {
      productoId: 'torta',
      cantidad: 15,
    }),
  );
});

test('Apariencia guardada desde la web', async () => {
  jest.mocked(guardarTema).mockResolvedValue({ ...datos.apariencia, tema: paleta('oceano').tema });
  render(<DisenoDelNegocio />);
  fireEvent.click(await screen.findByLabelText(/Océano/));
  fireEvent.click(screen.getByRole('button', { name: 'Guardar apariencia' }));
  await waitFor(() =>
    expect(guardarTema).toHaveBeenCalledWith(
      'dulce-portal',
      'token-admin',
      expect.objectContaining({ paleta: 'oceano' }),
    ),
  );
});

test('Portada elegida desde Diseño', async () => {
  const conFotos = {
    ...datos,
    secciones: [
      {
        ...datos.secciones[0],
        productos: [
          { ...torta, foto: '/demo/productos/torta.webp' },
          { ...torta, id: 'pie', nombre: 'Pie de limón', foto: '/demo/productos/pie.webp' },
        ],
      },
    ],
  } as CatalogoAdministrado;
  jest.mocked(consultarCatalogo).mockResolvedValue(conFotos);
  jest
    .mocked(guardarPlatoDePortada)
    .mockResolvedValue({ ...datos.apariencia, platoDePortada: 'pie' });
  render(<DisenoDelNegocio />);

  const portada = await screen.findByRole('region', { name: 'Foto de portada' });
  expect(within(portada).getByRole('button', { name: 'Automática' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(within(portada).getByRole('button', { name: 'Pie de limón' }));

  await waitFor(() =>
    expect(guardarPlatoDePortada).toHaveBeenCalledWith('dulce-portal', 'token-admin', 'pie'),
  );
  expect(within(portada).getByRole('button', { name: 'Pie de limón' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(await within(portada).findByText('Portada guardada.')).toBeVisible();
});
