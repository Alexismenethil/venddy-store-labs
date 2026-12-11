import { type RequestHandler, type Response, Router } from 'express';
import type { ConsultarReporteDeVentas } from '../aplicacion/consultar-reporte-de-ventas.caso-uso';
import type { LectorDeVentas } from '../aplicacion/lector-de-ventas';

const BASE = '/api/v1/negocios/:subdominio/reportes';

export interface ProteccionDeReportes {
  reglas: RequestHandler[];
  negocioAutenticado: (res: Response) => string;
}

export function rutasDeReportes(
  reporte: ConsultarReporteDeVentas,
  { reglas, negocioAutenticado: negocio }: ProteccionDeReportes,
  lector: LectorDeVentas,
) {
  const rutas = Router();
  const periodo = (consulta: Record<string, unknown>) => ({
    desde: String(consulta.desde),
    hasta: String(consulta.hasta),
  });
  rutas.use(BASE, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  rutas.get(`${BASE}/ventas.csv`, ...reglas, async (req, res) => {
    const { desde, hasta } = periodo(req.query);
    const csv = await reporte.exportar(negocio(res), { desde, hasta });
    res
      .type('text/csv; charset=utf-8')
      .attachment(`ventas-${req.params.subdominio}-${desde}-${hasta}.csv`)
      .send(csv);
  });
  rutas.get(`${BASE}/ventas`, ...reglas, async (req, res) => {
    res.json(await reporte.ejecutar(negocio(res), periodo(req.query)));
  });
  rutas.get(`${BASE}/lectura`, ...reglas, async (_req, res) => {
    res.json(await lector.estado(negocio(res)));
  });
  rutas.post(`${BASE}/lectura`, ...reglas, async (req, res) => {
    const id = negocio(res);
    res.json(await lector.leer(id, await reporte.ejecutar(id, periodo(req.body))));
  });
  rutas.post(`${BASE}/preguntas`, ...reglas, async (req, res) => {
    const id = negocio(res);
    const { pregunta, ...rango } = req.body;
    res.json(await lector.responder(id, pregunta, await reporte.ejecutar(id, periodo(rango))));
  });
  return rutas;
}
