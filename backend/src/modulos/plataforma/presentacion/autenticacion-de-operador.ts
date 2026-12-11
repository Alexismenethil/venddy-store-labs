import type { Request, RequestHandler, Response } from 'express';
import type { IngresoDeOperadores } from '../aplicacion/operadores.casos-de-uso';
import type { SesionDeOperador } from '../aplicacion/puertos';

export const tokenDelOperador = (req: Request) =>
  /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(req.get('authorization') ?? '')?.[1] ?? '';

export function autenticacionDeOperador(ingreso: IngresoDeOperadores): RequestHandler {
  return async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.locals.sesionDeOperador = await ingreso.consultar(tokenDelOperador(req));
    next();
  };
}

export const sesionDelOperador = (res: Response) => res.locals.sesionDeOperador as SesionDeOperador;
