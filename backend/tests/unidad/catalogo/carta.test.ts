import { ErrorDeDominio } from '../../../src/compartido/dominio/errores';
import { ConsultarCartaCasoUso } from '../../../src/modulos/catalogo/aplicacion/consultar-carta.caso-uso';
import {
  armarCarta,
  type DatosDeCarta,
  type ProductoGuardado,
} from '../../../src/modulos/catalogo/dominio/carta/carta';
import { resolverTema } from '../../../src/modulos/catalogo/dominio/tema/tema';

const NEGOCIO = {
  id: 'n1',
  nombre: 'Dulce Portal',
  subdominio: 'dulce-portal',
  tipo: 'cafeteria',
} as const;

function producto(cambios: Partial<ProductoGuardado> = {}): ProductoGuardado {
  return {
    id: 'p1',
    nombre: 'Crepe de fresa',
    descripcion: null,
    foto: null,
    disponible: true,
    tamanos: [
      { id: 't1', nombre: 'Simple', precioCentimos: 1600, saboresMaximos: 0, disponible: true },
    ],
    sabores: [],
    toppings: [],
    ...cambios,
  };
}

const datos = (productos: ProductoGuardado[], tema: DatosDeCarta['tema'] = null): DatosDeCarta => ({
  tema,
  fotoDeFondo: null,
  secciones: [{ id: 's1', nombre: 'Dulces', productos }],
});

function consultar(lectura: DatosDeCarta, negocio: typeof NEGOCIO | null = NEGOCIO) {
  const cartas = { leer: jest.fn(async () => lectura) };
  const casoDeUso = new ConsultarCartaCasoUso({ ejecutar: async () => negocio }, cartas);
  return { cartas, ejecutar: () => casoDeUso.ejecutar('dulce-portal') };
}

describe('Variantes del producto', () => {
  test('Precio desde un tamaño disponible', () => {
    const carta = armarCarta(
      NEGOCIO,
      datos([
        producto({
          tamanos: [
            { id: 't1', nombre: 'Mini', precioCentimos: 600, saboresMaximos: 0, disponible: false },
            {
              id: 't2',
              nombre: 'Simple',
              precioCentimos: 1100,
              saboresMaximos: 0,
              disponible: true,
            },
            {
              id: 't3',
              nombre: 'Doble',
              precioCentimos: 1500,
              saboresMaximos: 0,
              disponible: true,
            },
          ],
        }),
      ]),
    );

    expect(carta.secciones[0]?.productos[0]?.desdeCentimos).toBe(1100);
  });
});

describe('Disponibilidad visible', () => {
  test('Producto agotado en la carta', () => {
    const carta = armarCarta(
      NEGOCIO,
      datos([
        producto({
          tamanos: [
            {
              id: 't1',
              nombre: 'Simple',
              precioCentimos: 1600,
              saboresMaximos: 0,
              disponible: false,
            },
          ],
        }),
      ]),
    );

    expect(carta.secciones[0]?.productos[0]).toMatchObject({
      disponible: false,
      desdeCentimos: null,
    });
  });

  test('un producto no disponible conserva su precio desde los tamaños disponibles', () => {
    const carta = armarCarta(NEGOCIO, datos([producto({ disponible: false })]));

    expect(carta.secciones[0]?.productos[0]).toMatchObject({
      disponible: false,
      desdeCentimos: 1600,
    });
  });

  test('omite las secciones sin productos publicados', () => {
    expect(armarCarta(NEGOCIO, datos([])).secciones).toEqual([]);
  });
});

describe('Tema guardado por negocio', () => {
  test('Tema guardado en la carta', async () => {
    const preferencias = {
      paleta: 'carbon',
      tipografia: 'moderna',
      formaDeFoto: 'redondeada',
    } as const;

    const carta = await consultar(datos([producto()], preferencias)).ejecutar();

    expect(carta.tema).toEqual(resolverTema(preferencias).tema);
    expect(carta.negocio).toEqual({ nombre: 'Dulce Portal', subdominio: 'dulce-portal' });
  });

  test('Negocio sin tema guardado', async () => {
    const carta = await consultar(datos([producto()])).ejecutar();

    expect(carta.tema).toMatchObject({ estiloDeFondo: 'liso', formaDeFoto: 'redondeada' });
  });
});

describe('Negocio identificado por su subdominio', () => {
  test('rechaza un negocio inexistente o suspendido sin leer su carta', async () => {
    const { cartas, ejecutar } = consultar(datos([]), null);

    await expect(ejecutar()).rejects.toMatchObject({
      constructor: ErrorDeDominio,
      tipo: 'no-encontrado',
      codigo: 'negocio-no-encontrado',
    });
    expect(cartas.leer).not.toHaveBeenCalled();
  });
});
