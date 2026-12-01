import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

const IDENTIFICADOR_VALIDO = /^[A-Za-z0-9._-]{1,128}$/;

export function registroDeSolicitudes(bitacora: Logger) {
  return pinoHttp({
    logger: bitacora,
    quietReqLogger: true,
    genReqId: (req, res) => {
      const recibido = req.headers['x-request-id'];
      const identificador =
        typeof recibido === 'string' && IDENTIFICADOR_VALIDO.test(recibido)
          ? recibido
          : randomUUID();
      res.setHeader('x-request-id', identificador);
      return identificador;
    },
    autoLogging: { ignore: (req) => req.url?.startsWith('/salud/') ?? false },
    customLogLevel: (_req, res, error) => {
      if (error || res.statusCode >= 500) return 'error';
      return res.statusCode >= 400 ? 'warn' : 'info';
    },
  });
}
