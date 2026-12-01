import { Router } from 'express';
import type { AdministrarEstaciones } from '../aplicacion/administrar-estaciones.caso-uso';
import type { CambioDeEstacion } from '../aplicacion/puertos-de-cocina';
import type { ProteccionDeMesas } from './mesas-del-negocio.rutas';

const BASE = '/api/v1/negocios/:subdominio/estaciones';

export function rutasDeEstaciones(
  estaciones: AdministrarEstaciones,
  { reglas, negocioAutenticado }: ProteccionDeMesas,
) {
  const rutas = Router();
  rutas.get(BASE, ...reglas, async (_req, res) => {
    res.json(await estaciones.listar(negocioAutenticado(res)));
  });
  rutas.post(BASE, ...reglas, async (req, res) => {
    res
      .status(201)
      .json(await estaciones.crear(negocioAutenticado(res), req.body.nombre as string));
  });
  rutas.patch(`${BASE}/:id`, ...reglas, async (req, res) => {
    const cambio = req.body as CambioDeEstacion;
    res.json(
      await estaciones.cambiar(negocioAutenticado(res), String(req.params.id).toLowerCase(), {
        ...cambio,
        seccionIds: normalizar(cambio.seccionIds),
        personalIds: normalizar(cambio.personalIds),
      }),
    );
  });
  return rutas;
}

export function normalizar(ids?: string[]) {
  return ids && [...new Set(ids.map((id) => id.toLowerCase()))];
}
