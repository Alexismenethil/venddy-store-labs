import type { Logger } from 'pino';

export interface ServidorCerrable {
  close(alTerminar: (error?: Error) => void): unknown;
}

export interface PoolCerrable {
  end(): Promise<void>;
}

export interface OpcionesDeCierre {
  servidor: ServidorCerrable;
  pool: PoolCerrable;
  bitacora: Logger;
  plazoMs: number;
  salir: (codigo: number) => void;
}

export function crearCierreOrdenado({
  servidor,
  pool,
  bitacora,
  plazoMs,
  salir,
}: OpcionesDeCierre) {
  let cerrando = false;

  return async (motivo: string): Promise<void> => {
    if (cerrando) return;
    cerrando = true;
    bitacora.info({ motivo }, 'Cerrando la API');

    const plazo = setTimeout(() => {
      bitacora.error({ plazoMs }, 'Plazo de cierre vencido');
      salir(1);
    }, plazoMs);
    plazo.unref();

    try {
      await new Promise<void>((resolver, rechazar) => {
        servidor.close((error) => (error ? rechazar(error) : resolver()));
      });
      await pool.end();
      clearTimeout(plazo);
      bitacora.info('API detenida');
      salir(0);
    } catch (error) {
      clearTimeout(plazo);
      bitacora.error({ err: error }, 'La API no pudo cerrarse en orden');
      salir(1);
    }
  };
}
