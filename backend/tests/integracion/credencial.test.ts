import { Pool } from 'pg';
import { iniciar } from '../../src/servidor';
import { capturarBitacora } from '../ayuda/app-de-prueba';
import { URL_PRUEBAS_APP, URL_PRUEBAS_PROPIETARIO } from '../ayuda/entorno-de-pruebas';

const iniciarCon = (NODE_ENV: string, DATABASE_URL: string) => {
  const captura = capturarBitacora();
  const intento = iniciar(
    {
      NODE_ENV,
      DATABASE_URL,
      PORT: '0',
      SECRETO_DE_SEGUIMIENTO: 'secreto-ficticio-para-pruebas-solamente',
    },
    { destinoBitacora: captura.destino, salir: jest.fn() },
  );
  return { intento, lineas: captura.lineas };
};

describe('Credencial de operación restringida', () => {
  test('Rol de aplicación aceptado', async () => {
    const { intento } = iniciarCon('production', URL_PRUEBAS_APP);

    const api = await intento;

    expect(api.servidor.listening).toBe(true);
    await api.detener();
  });

  test('Rol privilegiado en producción', async () => {
    const { intento } = iniciarCon('production', URL_PRUEBAS_PROPIETARIO);
    const contrasena = new URL(URL_PRUEBAS_PROPIETARIO).password;

    const error: Error = await intento.then(
      () => new Error('La API no debió iniciar'),
      (motivo: Error) => motivo,
    );

    expect(error.name).toBe('CredencialPrivilegiada');
    expect(error.message).toContain('venddy_propietario');
    expect(error.message).not.toContain(contrasena);
  });

  test('Rol privilegiado en desarrollo', async () => {
    const { intento, lineas } = iniciarCon('development', URL_PRUEBAS_PROPIETARIO);

    const api = await intento;
    const advertencia = lineas.find((linea) => linea.includes('"level":40'));

    expect(api.servidor.listening).toBe(true);
    expect(advertencia).toContain('venddy_propietario');
    await api.detener();
  });
});

describe('Roles separados en el entorno local', () => {
  test('Roles del entorno local', async () => {
    const pool = new Pool({ connectionString: URL_PRUEBAS_PROPIETARIO });
    try {
      const { rows } = await pool.query(
        `select rolname, rolsuper, rolbypassrls, rolcreatedb, rolcreaterole
           from pg_roles where rolname in ('venddy_propietario', 'venddy_app') order by rolname`,
      );

      expect(rows.map((fila) => fila.rolname)).toEqual(['venddy_app', 'venddy_propietario']);
      expect(rows[0]).toEqual({
        rolname: 'venddy_app',
        rolsuper: false,
        rolbypassrls: false,
        rolcreatedb: false,
        rolcreaterole: false,
      });
    } finally {
      await pool.end();
    }
  });
});
