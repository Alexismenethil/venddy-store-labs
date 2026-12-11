import { type Request, Router } from 'express';
import type { AltaPropia } from '../aplicacion/altas.casos-de-uso';
import type { AltaConCarta } from '../dominio/alta-de-negocio';

const BASE = '/api/v1/altas';

const credencial = (req: Request) =>
  /^Bearer (\S{10,4096})$/i.exec(req.get('authorization') ?? '')?.[1] ?? '';

export function rutasDeAltas(altas: AltaPropia) {
  const rutas = Router();
  rutas.use(BASE, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  rutas.get(`${BASE}/asistente`, async (req, res) => {
    res.json(await altas.estado(credencial(req)));
  });
  rutas.post(`${BASE}/propuestas`, async (req, res) => {
    const { descripcion } = req.body as { descripcion: string };
    res.json(await altas.proponer(credencial(req), descripcion));
  });
  rutas.post(BASE, async (req, res) => {
    res.status(201).json(await altas.crear(credencial(req), req.body as AltaConCarta));
  });
  return rutas;
}
