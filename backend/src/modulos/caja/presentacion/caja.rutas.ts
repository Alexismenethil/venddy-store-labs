import { type RequestHandler, type Response, Router } from 'express';
import type { OperarCobros, SolicitudDeCobro } from '../aplicacion/cobro.casos-de-uso';
import type { OperadorDeCaja, SolicitudDeMovimiento } from '../aplicacion/puertos';
import type { OperarTurno } from '../aplicacion/turno.casos-de-uso';

const BASE = '/api/v1/negocios/:subdominio/caja';

export interface ProteccionDeCaja {
  turno: RequestHandler[];
  cobro: RequestHandler[];
  acceso: (res: Response) => OperadorDeCaja;
}

export function rutasDeCaja(
  turno: OperarTurno,
  cobros: OperarCobros,
  proteccion: ProteccionDeCaja,
) {
  const rutas = Router();
  const { acceso } = proteccion;
  rutas.get(`${BASE}/turno`, ...proteccion.turno, async (_req, res) =>
    res.json({ turno: await turno.consultar(acceso(res).negocioId) }),
  );
  rutas.post(`${BASE}/turno`, ...proteccion.turno, async (req, res) => {
    res.status(201).json(await turno.abrir(acceso(res), req.body.fondoCentimos));
  });
  rutas.post(`${BASE}/turno/movimientos`, ...proteccion.turno, async (req, res) => {
    res.status(201).json(await turno.mover(acceso(res), req.body as SolicitudDeMovimiento));
  });
  rutas.post(`${BASE}/turno/cierre`, ...proteccion.turno, async (req, res) => {
    res.json(await turno.cerrar(acceso(res), req.body.contadoCentimos, req.body.observacion));
  });
  rutas.get(`${BASE}/cuentas`, ...proteccion.cobro, async (_req, res) =>
    res.json(await cobros.cuentas(acceso(res).negocioId)),
  );
  rutas.get(`${BASE}/cobros`, ...proteccion.cobro, async (_req, res) =>
    res.json(await cobros.listar(acceso(res).negocioId)),
  );
  rutas.post(`${BASE}/cobros`, ...proteccion.cobro, async (req, res) => {
    const solicitud = req.body as SolicitudDeCobro;
    const { nuevo, nota } = await cobros.registrar(
      acceso(res),
      String(req.get('Idempotency-Key')).toLowerCase(),
      {
        ...solicitud,
        pedidoIds: [...new Set(solicitud.pedidoIds.map((id) => id.toLowerCase()))],
      },
    );
    if (nuevo) res.location(`/api/v1/negocios/${req.params.subdominio}/caja/cobros/${nota.id}`);
    res.status(nuevo ? 201 : 200).json(nota);
  });
  rutas.get(`${BASE}/cobros/:id`, ...proteccion.cobro, async (req, res) => {
    res.json(await cobros.nota(acceso(res).negocioId, String(req.params.id).toLowerCase()));
  });
  return rutas;
}
