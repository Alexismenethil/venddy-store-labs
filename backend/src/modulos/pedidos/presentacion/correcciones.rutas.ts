import { type RequestHandler, type Response, Router } from 'express';
import { ProblemaHttp } from '../../../compartido/presentacion/problema';
import type { AccesoDeCorreccion, CorregirPedido } from '../aplicacion/corregir-pedido.caso-uso';

export interface ProteccionDeCorrecciones {
  reglas: RequestHandler[];
  acceso: (res: Response) => AccesoDeCorreccion;
}

const BASE = '/api/v1/negocios/:subdominio/pedidos/:id';

function leerMotivo(motivo: string) {
  const limpio = motivo.trim();
  if ([...limpio].length < 10)
    throw new ProblemaHttp({
      estado: 400,
      codigo: 'solicitud-invalida',
      titulo: 'Motivo incompleto',
      detalle: 'Escribe un motivo de al menos diez caracteres.',
    });
  return limpio;
}

export function rutasDeCorrecciones(
  cambios: CorregirPedido,
  { reglas, acceso }: ProteccionDeCorrecciones,
) {
  const rutas = Router();
  rutas.post(`${BASE}/anulacion`, ...reglas, async (req, res) => {
    res.json(
      await cambios.anular(
        acceso(res),
        String(req.params.id).toLowerCase(),
        leerMotivo(req.body.motivo),
      ),
    );
  });
  rutas.put(`${BASE}/lineas/:indice/cantidad`, ...reglas, async (req, res) => {
    res.json(
      await cambios.retirar(
        acceso(res),
        String(req.params.id).toLowerCase(),
        Number(req.params.indice),
        req.body.cantidad,
        leerMotivo(req.body.motivo),
      ),
    );
  });
  return rutas;
}
