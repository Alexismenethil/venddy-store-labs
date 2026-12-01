import { type RequestHandler, type Response, Router } from 'express';
import type { AdministrarExistencias } from '../aplicacion/administrar-existencias';
import type { OperadorDeStock } from '../aplicacion/puertos';

const BASE = '/api/v1/negocios/:subdominio/inventario';

export interface ProteccionDeInventario {
  reglas: RequestHandler[];
  acceso: (res: Response) => OperadorDeStock;
}

export function rutasDeInventario(
  operar: AdministrarExistencias,
  { reglas, acceso }: ProteccionDeInventario,
) {
  const rutas = Router();
  rutas.use(BASE, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  rutas.get(BASE, ...reglas, async (_req, res) =>
    res.json(await operar.listar(acceso(res).negocioId)),
  );
  rutas.post(BASE, ...reglas, async (req, res) =>
    res.status(201).json(await operar.activar(acceso(res), req.body)),
  );
  rutas.delete(`${BASE}/:id`, ...reglas, async (req, res) => {
    await operar.desactivar(acceso(res).negocioId, String(req.params.id).toLowerCase());
    res.sendStatus(204);
  });
  rutas.post(`${BASE}/:id/ajustes`, ...reglas, async (req, res) => {
    const { nuevo, ...resultado } = await operar.ajustar(
      acceso(res),
      String(req.params.id).toLowerCase(),
      String(req.get('Idempotency-Key')).toLowerCase(),
      req.body,
    );
    res.status(nuevo ? 201 : 200).json(resultado);
  });
  rutas.get(`${BASE}/:id/movimientos`, ...reglas, async (req, res) => {
    const antes = typeof req.query.antes === 'string' ? req.query.antes : undefined;
    res.json(
      await operar.consultarHistorial(
        acceso(res).negocioId,
        String(req.params.id).toLowerCase(),
        antes,
      ),
    );
  });
  return rutas;
}
