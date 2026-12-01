import { Pool } from 'pg';
import request from 'supertest';
import { iniciar } from '../../src/servidor';
import { capturarBitacora } from '../ayuda/app-de-prueba';
import { esperarHasta, URL_PRUEBAS_APP } from '../ayuda/entorno-de-pruebas';

test('libera las conexiones de PostgreSQL si el puerto de la API está ocupado', async () => {
  const variables = { NODE_ENV: 'test', PORT: '0', DATABASE_URL: URL_PRUEBAS_APP };
  const opciones = { destinoBitacora: capturarBitacora().destino, salir: jest.fn() };
  const api = await iniciar(variables, opciones);
  const cerrarPool = jest.spyOn(Pool.prototype, 'end');

  try {
    await expect(
      iniciar({ ...variables, PORT: String(api.puerto) }, opciones),
    ).rejects.toMatchObject({
      code: 'EADDRINUSE',
    });
    expect(cerrarPool).toHaveBeenCalledTimes(1);
  } finally {
    cerrarPool.mockRestore();
    await api.detener();
  }
});

describe('Cierre ordenado', () => {
  test('Señal de terminación', async () => {
    const salir = jest.fn();
    const { destino, lineas } = capturarBitacora();
    const api = await iniciar(
      { NODE_ENV: 'test', PORT: '0', DATABASE_URL: URL_PRUEBAS_APP },
      { destinoBitacora: destino, salir },
    );

    const respuesta = await request(`http://127.0.0.1:${api.puerto}`).get('/salud/listo');
    expect(respuesta.status).toBe(200);

    process.emit('SIGTERM', 'SIGTERM');
    await esperarHasta(() => salir.mock.calls.length > 0);

    expect(salir).toHaveBeenCalledWith(0);
    expect(api.servidor.listening).toBe(false);
    await expect(api.baseDeDatos.query('select 1')).rejects.toThrow();
    expect(lineas.join('')).toContain('API detenida');
  });
});
