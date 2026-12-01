import { ConsultarCartaCasoUso } from '../../../src/modulos/catalogo/aplicacion/consultar-carta.caso-uso';
import type { DatosDeCarta } from '../../../src/modulos/catalogo/dominio/carta/carta';
import { CartaEnCache } from '../../../src/modulos/catalogo/infraestructura/carta-en-cache';

const conPrecio = (precioCentimos: number): DatosDeCarta => ({
  tema: null,
  fotoDeFondo: null,
  secciones: [
    {
      id: 's1',
      nombre: 'Dulces',
      productos: [
        {
          id: 'p1',
          nombre: 'Crepe',
          descripcion: null,
          foto: null,
          disponible: true,
          tamanos: [
            { id: 't1', nombre: 'Simple', precioCentimos, saboresMaximos: 0, disponible: true },
          ],
          sabores: [],
          toppings: [],
        },
      ],
    },
  ],
});

function diferida<T>() {
  let resolver: (valor: T) => void = () => undefined;
  const promesa = new Promise<T>((r) => {
    resolver = r;
  });
  return { promesa, resolver };
}

function escenario(opciones: { ttlMs?: number; maximo?: number } = {}) {
  let ahora = 0;
  const origen = { leer: jest.fn(async (_negocioId: string) => conPrecio(1600)) };
  const cache = new CartaEnCache(origen, {
    ttlMs: opciones.ttlMs ?? 20_000,
    maximo: opciones.maximo,
    ahora: () => ahora,
  });
  const buscarNegocio = {
    ejecutar: jest.fn(async (subdominio: string) => ({
      id: subdominio,
      nombre: subdominio,
      subdominio,
      tipo: 'cafeteria' as const,
    })),
  };
  return {
    origen,
    cache,
    buscarNegocio,
    consultar: new ConsultarCartaCasoUso(buscarNegocio, cache),
    avanzar: (ms: number) => {
      ahora += ms;
    },
  };
}

const precioDe = (carta: Awaited<ReturnType<ConsultarCartaCasoUso['ejecutar']>>) =>
  carta.secciones[0]?.productos[0]?.desdeCentimos;

describe('Caché de la carta', () => {
  test('Consulta repetida desde la caché', async () => {
    const { origen, buscarNegocio, consultar, avanzar } = escenario();

    await consultar.ejecutar('dulce-portal');
    avanzar(5_000);
    await consultar.ejecutar('dulce-portal');

    expect(buscarNegocio.ejecutar).toHaveBeenCalledTimes(2);
    expect(origen.leer).toHaveBeenCalledTimes(1);
  });

  test('Cambio visible en 20 segundos', async () => {
    const { origen, consultar, avanzar } = escenario();

    await consultar.ejecutar('dulce-portal');
    origen.leer.mockResolvedValue(conPrecio(1800));
    avanzar(19_999);
    expect(precioDe(await consultar.ejecutar('dulce-portal'))).toBe(1600);
    avanzar(1);

    expect(precioDe(await consultar.ejecutar('dulce-portal'))).toBe(1800);
  });

  test('Invalidación por negocio', async () => {
    const { origen, cache, consultar } = escenario();
    const anterior = diferida<DatosDeCarta>();
    origen.leer.mockImplementationOnce(() => anterior.promesa);
    const pendiente = consultar.ejecutar('primero');
    await consultar.ejecutar('segundo');

    cache.invalidar('primero');
    origen.leer.mockResolvedValue(conPrecio(1800));
    expect(precioDe(await consultar.ejecutar('primero'))).toBe(1800);
    await consultar.ejecutar('segundo');
    anterior.resolver(conPrecio(1200));
    await pendiente;

    expect(precioDe(await consultar.ejecutar('primero'))).toBe(1800);
    expect(origen.leer.mock.calls.map(([negocioId]) => negocioId)).toEqual([
      'primero',
      'segundo',
      'primero',
    ]);
  });

  test('Consultas simultáneas sin caché', async () => {
    const { origen, consultar } = escenario();

    await Promise.all(Array.from({ length: 50 }, () => consultar.ejecutar('dulce-portal')));

    expect(origen.leer).toHaveBeenCalledTimes(1);
  });

  test('descarta una lectura fallida y vuelve a leer', async () => {
    const { origen, cache } = escenario();
    origen.leer.mockRejectedValueOnce(new Error('sin conexión'));

    await expect(cache.leer('dulce-portal')).rejects.toThrow('sin conexión');
    await expect(cache.leer('dulce-portal')).resolves.toEqual(conPrecio(1600));
    expect(origen.leer).toHaveBeenCalledTimes(2);
  });

  test('con TTL 0 lee el catálogo en cada consulta', async () => {
    const { origen, cache } = escenario({ ttlMs: 0 });

    await Promise.all([cache.leer('dulce-portal'), cache.leer('dulce-portal')]);

    expect(origen.leer).toHaveBeenCalledTimes(2);
  });

  test('al superar el límite descarta la carta más antigua', async () => {
    const { origen, cache } = escenario({ maximo: 2 });

    for (const negocio of ['a', 'b', 'c', 'b', 'a']) await cache.leer(negocio);

    expect(origen.leer.mock.calls.map(([negocioId]) => negocioId)).toEqual(['a', 'b', 'c', 'a']);
  });
});
