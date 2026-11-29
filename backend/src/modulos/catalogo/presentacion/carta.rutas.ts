import { Router } from 'express';
import type { ConsultarCartaCasoUso } from '../aplicacion/consultar-carta.caso-uso';

export function rutasDeCarta(consultarCarta: Pick<ConsultarCartaCasoUso, 'ejecutar'>): Router {
  const rutas = Router();

  rutas.get('/api/v1/negocios/:subdominio/carta', async (req, res) => {
    const carta = await consultarCarta.ejecutar(req.params.subdominio);
    res.set('cache-control', 'no-cache').json(carta);
  });

  return rutas;
}
