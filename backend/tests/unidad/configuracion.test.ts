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
    expect(configuracion.origenWeb).toBe('http://localhost:3000');
  });

  test('convierte los valores numéricos del entorno', () => {
    const configuracion = leerConfiguracion({
      NODE_ENV: 'production',
      DATABASE_URL: URL_VALIDA,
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
