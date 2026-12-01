import { ConsultarSaludCasoUso } from '../../src/compartido/aplicacion/consultar-salud.caso-uso';
import { crearCierreOrdenado } from '../../src/compartido/infraestructura/cierre-ordenado';
import { capturarBitacora } from '../ayuda/app-de-prueba';

const dependencia = (nombre: string, responde: boolean) => ({
  nombre,
  comprobar: async () => {
    if (!responde) throw new Error('sin respuesta');
  },
});

describe('ConsultarSaludCasoUso', () => {
  test('informa listo cuando todas las dependencias responden', async () => {
    const informe = await new ConsultarSaludCasoUso([dependencia('baseDeDatos', true)]).ejecutar();

    expect(informe).toEqual({ listo: true, dependencias: { baseDeDatos: 'disponible' } });
  });

  test('informa no listo cuando una dependencia falla', async () => {
    const informe = await new ConsultarSaludCasoUso([
      dependencia('baseDeDatos', true),
      dependencia('almacen', false),
    ]).ejecutar();

    expect(informe).toEqual({
      listo: false,
      dependencias: { baseDeDatos: 'disponible', almacen: 'no-disponible' },
    });
  });
});

describe('Cierre ordenado', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('Plazo de cierre vencido', () => {
    jest.useFakeTimers();
    const salir = jest.fn();
    const { bitacora, lineas } = capturarBitacora();
    const cerrar = crearCierreOrdenado({
      servidor: { close: () => undefined },
      pool: { end: async () => undefined },
      bitacora,
      plazoMs: 5_000,
      salir,
    });

    void cerrar('SIGTERM');
    jest.advanceTimersByTime(5_000);

    expect(salir).toHaveBeenCalledWith(1);
    expect(lineas.join('')).toContain('Plazo de cierre vencido');
  });

  test('sale con código 1 si falla el cierre', async () => {
    const salir = jest.fn();
    const cerrar = crearCierreOrdenado({
      servidor: { close: (alTerminar) => alTerminar(new Error('no cerró')) },
      pool: { end: async () => undefined },
      bitacora: capturarBitacora().bitacora,
      plazoMs: 5_000,
      salir,
    });

    await cerrar('SIGINT');
    await cerrar('SIGINT');

    expect(salir).toHaveBeenCalledTimes(1);
    expect(salir).toHaveBeenCalledWith(1);
  });
});
