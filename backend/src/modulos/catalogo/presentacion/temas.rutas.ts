import { Router } from 'express';
import type { ConsultarPaletasCasoUso } from '../aplicacion/consultar-paletas.caso-uso';
import type { PrevisualizarTemaCasoUso } from '../aplicacion/previsualizar-tema.caso-uso';
import type { PreferenciasDeTema } from '../dominio/tema/tema';

export function rutasDeTemas(
  consultarPaletas: Pick<ConsultarPaletasCasoUso, 'ejecutar'>,
  previsualizarTema: Pick<PrevisualizarTemaCasoUso, 'ejecutar'>,
): Router {
  const rutas = Router();

  rutas.get('/api/v1/temas/paletas', (_req, res) => {
    res.json({ paletas: consultarPaletas.ejecutar() });
  });

  rutas.post('/api/v1/temas/vista-previa', (req, res) => {
    res.json(previsualizarTema.ejecutar(req.body as PreferenciasDeTema));
  });

  return rutas;
}
