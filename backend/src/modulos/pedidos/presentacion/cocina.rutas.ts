import { type RequestHandler, type Response, Router } from 'express';
import type { AccesoDeCocina, OperarCocina } from '../aplicacion/operar-cocina.caso-uso';
import type { EstadoDeComanda } from '../dominio/comanda';
import { normalizar } from './estaciones.rutas';

const BASE = '/api/v1/negocios/:subdominio/cocina';

export interface ProteccionDeCocina {
  reglas: RequestHandler[];
  acceso: (res: Response) => AccesoDeCocina;
}

export function rutasDeCocina(cocina: OperarCocina, { reglas, acceso }: ProteccionDeCocina) {
  const rutas = Router();
  rutas.get(BASE, ...reglas, async (_req, res) => {
    res.json(await cocina.tablero(acceso(res)));
  });
  rutas.post(`${BASE}/vistas`, ...reglas, async (req, res) => {
    await cocina.registrarVistas(acceso(res), normalizar(req.body.comandaIds as string[]) ?? []);
    res.status(204).end();
  });
  rutas.put(`${BASE}/comandas/:id/estado`, ...reglas, async (req, res) => {
    res.json(
      await cocina.cambiar(
        acceso(res),
        String(req.params.id).toLowerCase(),
        req.body.estado as Exclude<EstadoDeComanda, 'anulada'>,
      ),
    );
  });
  rutas.post(`${BASE}/pedidos/:id/entrega`, ...reglas, async (req, res) => {
    res.json(await cocina.entregar(acceso(res), String(req.params.id).toLowerCase()));
  });
  return rutas;
}
