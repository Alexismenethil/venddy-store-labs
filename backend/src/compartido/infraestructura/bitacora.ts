import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino';

const CAMPOS_CENSURADOS = [
  'req.headers.authorization',
  'req.headers["idempotency-key"]',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  '*.contrasena',
  '*.password',
  '*.pin',
  '*.token',
  '*.clave',
];

export interface OpcionesDeBitacora {
  nivel: string;
  legible: boolean;
  destino?: DestinationStream;
}

export function crearBitacora({ nivel, legible, destino }: OpcionesDeBitacora): Logger {
  const opciones: LoggerOptions = {
    level: nivel,
    base: { servicio: 'venddy-api' },
    redact: { paths: CAMPOS_CENSURADOS, censor: '[censurado]' },
  };

  if (destino) return pino(opciones, destino);
  if (!legible) return pino(opciones);
  return pino({
    ...opciones,
    transport: {
      target: 'pino-pretty',
      options: { translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname,servicio' },
    },
  });
}
