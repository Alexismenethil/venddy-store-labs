import { type RequestHandler, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { ProblemaHttp } from '../../../compartido/presentacion/problema';
import type { AdministrarPersonal } from '../aplicacion/personal.casos-de-uso';
import { AccesoBloqueado, type SesionesDelPersonal } from '../aplicacion/sesiones.casos-de-uso';
import { accesoPersonal, exigirPermiso } from './autorizacion';

const BASE = '/api/v1/negocios/:subdominio';

export function rutasDePersonal(
  resolver: (subdominio: string) => Promise<{ id: string } | null>,
  sesiones: SesionesDelPersonal,
  personal: AdministrarPersonal,
  autenticar: RequestHandler,
) {
  const rutas = Router();
  const configurar = exigirPermiso('configurar-catalogo-y-personal');
  const limitarIngreso = rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    identifier: 'ingreso-de-personal',
    handler: (_req, _res, next) =>
      next(
        new ProblemaHttp({
          estado: 429,
          codigo: 'demasiadas-solicitudes',
          titulo: 'Demasiados intentos',
          detalle: 'Intenta ingresar nuevamente en un minuto.',
        }),
      ),
  });

  async function negocioActivo(subdominio: string) {
    const negocio = await resolver(subdominio);
    if (!negocio)
      throw new ErrorDeDominio(
        'no-encontrado',
        'negocio-no-encontrado',
        'No hay un negocio activo con ese subdominio.',
      );
    return negocio.id;
  }

  rutas.get(`${BASE}/acceso`, async (req, res) => {
    const negocioId = await negocioActivo(req.params.subdominio);
    res.set('cache-control', 'no-store').json({ personal: await sesiones.listarAcceso(negocioId) });
  });

  rutas.post(`${BASE}/sesiones`, limitarIngreso, async (req, res) => {
    const negocioId = await negocioActivo(String(req.params.subdominio));
    const { personalId, pin } = req.body as { personalId: string; pin: string };
    try {
      const sesion = await sesiones.iniciar(negocioId, personalId.toLowerCase(), pin);
      res.set('cache-control', 'no-store').status(201).json(sesion);
    } catch (error) {
      if (!(error instanceof AccesoBloqueado)) throw error;
      res.set('retry-after', String(error.segundos));
      throw new ProblemaHttp({
        estado: 429,
        codigo: 'acceso-bloqueado',
        titulo: 'Acceso bloqueado',
        detalle: 'Espera antes de volver a marcar el PIN.',
      });
    }
  });

  rutas.get(`${BASE}/sesion`, autenticar, (_req, res) => {
    const { persona, venceEn } = accesoPersonal(res).sesion;
    res.json({ persona, venceEn });
  });

  rutas.delete(`${BASE}/sesion`, autenticar, async (_req, res) => {
    const acceso = accesoPersonal(res);
    await sesiones.cerrar(acceso.negocioId, acceso.sesion.id);
    res.status(204).end();
  });

  rutas.get(`${BASE}/personal`, autenticar, configurar, async (_req, res) => {
    res.json({ personal: await personal.listar(accesoPersonal(res).negocioId) });
  });

  rutas.post(`${BASE}/personal`, autenticar, configurar, async (req, res) => {
    res.status(201).json(await personal.crear(accesoPersonal(res).negocioId, req.body));
  });

  rutas.patch(`${BASE}/personal/:id`, autenticar, configurar, async (req, res) => {
    res.json(
      await personal.cambiar(accesoPersonal(res).negocioId, String(req.params.id), req.body),
    );
  });

  rutas.put(`${BASE}/personal/:id/pin`, autenticar, configurar, async (req, res) => {
    const { pin } = req.body as { pin: string };
    await personal.restablecer(accesoPersonal(res).negocioId, String(req.params.id), pin);
    res.status(204).end();
  });

  rutas.delete(`${BASE}/personal/:id/sesiones`, autenticar, configurar, async (req, res) => {
    await personal.revocar(accesoPersonal(res).negocioId, String(req.params.id));
    res.status(204).end();
  });

  return rutas;
}
