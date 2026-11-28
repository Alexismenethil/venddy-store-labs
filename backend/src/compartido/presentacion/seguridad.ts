import cors from 'cors';
import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { ProblemaHttp } from './problema';

export interface OpcionesDeSeguridad {
  origenWeb: string;
  limitePorMinuto: number;
}

export function esOrigenPermitido(origen: string, origenWeb: string): boolean {
  if (!URL.canParse(origen)) return false;
  const candidato = new URL(origen);
  const web = new URL(origenWeb);
  return (
    candidato.protocol === web.protocol &&
    candidato.port === web.port &&
    (candidato.hostname === web.hostname || candidato.hostname.endsWith(`.${web.hostname}`))
  );
}

export function seguridad({ origenWeb, limitePorMinuto }: OpcionesDeSeguridad): RequestHandler[] {
  return [
    helmet(),
    cors({
      origin: (origen, responder) => {
        responder(null, origen === undefined || esOrigenPermitido(origen, origenWeb));
      },
      credentials: true,
      exposedHeaders: ['x-request-id', 'retry-after'],
    }),
    rateLimit({
      windowMs: 60_000,
      limit: limitePorMinuto,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      skip: (req) => req.path.startsWith('/salud/'),
      handler: (_req, _res, next) => {
        next(
          new ProblemaHttp({
            estado: 429,
            codigo: 'demasiadas-solicitudes',
            titulo: 'Demasiadas solicitudes',
            detalle:
              'Superaste el límite de solicitudes por minuto. Intenta de nuevo en unos segundos.',
          }),
        );
      },
    }),
  ];
}
