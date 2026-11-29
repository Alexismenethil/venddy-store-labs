import type { RequestHandler, Response } from 'express';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { SesionVigente } from '../aplicacion/puertos';
import { type SesionesDelPersonal, sesionNoValida } from '../aplicacion/sesiones.casos-de-uso';
import { type Operacion, puede } from '../dominio/acceso';

type ResolverNegocio = (subdominio: string) => Promise<{ id: string } | null>;
interface Acceso {
  negocioId: string;
  sesion: SesionVigente;
}

export function accesoPersonal(res: Response): Acceso {
  const acceso = res.locals.accesoPersonal as Acceso | undefined;
  if (!acceso) throw sesionNoValida();
  return acceso;
}

export function autenticarPersonal(
  resolver: ResolverNegocio,
  sesiones: SesionesDelPersonal,
): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(req.get('authorization') ?? '')?.[1];
    if (!token) throw sesionNoValida();
    const negocio = await resolver(String(req.params.subdominio));
    if (!negocio) throw sesionNoValida();
    const sesion = await sesiones.consultar(negocio.id, token);
    res.locals.accesoPersonal = { negocioId: negocio.id, sesion } satisfies Acceso;
    res.set('cache-control', 'no-store');
    next();
  };
}

export function exigirPermiso(operacion: Operacion): RequestHandler {
  return (_req, res, next) => {
    verificarPermiso(accesoPersonal(res).sesion, operacion);
    next();
  };
}

export function verificarPermiso(sesion: SesionVigente, operacion: Operacion) {
  if (!puede(sesion.persona.rol, operacion)) {
    throw new ErrorDeDominio(
      'prohibido',
      'permiso-denegado',
      'Tu rol no tiene permiso para esta operación.',
    );
  }
}
