import {
  ConfiguracionInvalida,
  leerConfiguracion,
} from '../../src/compartido/infraestructura/configuracion';

const URL_VALIDA = 'postgresql://venddy_app:clave@localhost:5435/venddy';

describe('Configuración validada al iniciar', () => {
  test('Variable obligatoria ausente', () => {
    const leer = () => leerConfiguracion({ NODE_ENV: 'development' });

    expect(leer).toThrow(ConfiguracionInvalida);
    expect(leer).toThrow(/DATABASE_URL/);
  });

  test('Valor inválido sin exponer secretos', () => {
    const valor = 'mysql://root:SuperSecreta123@servidor/venddy';
    let mensaje = '';
    try {
      leerConfiguracion({ NODE_ENV: 'development', DATABASE_URL: valor });
    } catch (error) {
      mensaje = (error as Error).message;
    }

    expect(mensaje).toContain('DATABASE_URL');
    expect(mensaje).not.toContain('SuperSecreta123');
    expect(mensaje).not.toContain(valor);
  });

  test('Valores por defecto en desarrollo', () => {
    const configuracion = leerConfiguracion({ NODE_ENV: 'development', DATABASE_URL: URL_VALIDA });

    expect(configuracion.entorno).toBe('development');
    expect(configuracion.puerto).toBe(4000);
    expect(configuracion.pedidosPorMinutoPorMesa).toBe(10);
    expect(configuracion.origenWeb).toBe('http://localhost:3000');
  });

  test('acepta una caché de carta de 0 a 20 000 ms', () => {
    const leer = (CARTA_TTL_MS?: string) =>
      leerConfiguracion({ NODE_ENV: 'development', DATABASE_URL: URL_VALIDA, CARTA_TTL_MS });

    expect(leer().cartaTtlMs).toBe(20_000);
    expect(leer('0').cartaTtlMs).toBe(0);
    expect(() => leer('20001')).toThrow('CARTA_TTL_MS');
  });

  test('valida y normaliza la lista de operadores de plataforma', () => {
    const leer = (OPERADORES_DE_PLATAFORMA?: string) =>
      leerConfiguracion({ DATABASE_URL: URL_VALIDA, OPERADORES_DE_PLATAFORMA });

    expect(leer().operadoresDePlataforma).toEqual([]);
    expect(leer(' Lucia@Venddy.test,lucia@venddy.test ').operadoresDePlataforma).toEqual([
      'lucia@venddy.test',
    ]);
    expect(() => leer('correo-invalido')).toThrow(ConfiguracionInvalida);
  });

  test('Secreto de seguimiento en producción', () => {
    for (const SECRETO_DE_SEGUIMIENTO of [undefined, 'secreto-incompleto']) {
      const leer = () =>
        leerConfiguracion({
          NODE_ENV: 'production',
          DATABASE_URL: URL_VALIDA,
          SECRETO_DE_SEGUIMIENTO,
        });
      expect(leer).toThrow('SECRETO_DE_SEGUIMIENTO');
      expect(leer).not.toThrow('secreto-incompleto');
    }
  });

  test('convierte los valores numéricos del entorno', () => {
    const configuracion = leerConfiguracion({
      NODE_ENV: 'production',
      DATABASE_URL: URL_VALIDA,
      SECRETO_DE_SEGUIMIENTO: 'secreto-ficticio-para-pruebas-solamente',
      PORT: '8080',
      LIMITE_POR_MINUTO: '120',
      PROXIES_CONFIABLES: '1',
    });

    expect(configuracion).toMatchObject({
      entorno: 'production',
      puerto: 8080,
      limitePorMinuto: 120,
      proxiesConfiables: 1,
    });
  });
});
