import { type RequestHandler, type Response, Router } from 'express';
import type { AdministrarMesas } from '../aplicacion/administrar-mesas.caso-uso';

const BASE = '/api/v1/negocios/:subdominio/mesas';
export interface ProteccionDeMesas {
  reglas: RequestHandler[];
  negocioAutenticado: (res: Response) => string;
}

export function rutasDeMesas(mesas: AdministrarMesas, proteccion: ProteccionDeMesas) {
  const rutas = Router();
  const { reglas, negocioAutenticado } = proteccion;

  rutas.get(BASE, ...reglas, async (_req, res) => {
    res.json({ mesas: await mesas.listar(negocioAutenticado(res)) });
  });
  rutas.post(BASE, ...reglas, async (req, res) => {
    res.status(201).json(await mesas.crear(negocioAutenticado(res), req.body.nombre as string));
  });
  rutas.patch(`${BASE}/:id`, ...reglas, async (req, res) => {
    res.json(await mesas.cambiar(negocioAutenticado(res), String(req.params.id), req.body));
  });
  rutas.post(`${BASE}/:id/token`, ...reglas, async (req, res) => {
    res.json(await mesas.regenerar(negocioAutenticado(res), String(req.params.id)));
  });
  return rutas;
}
