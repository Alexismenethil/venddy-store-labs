import { Router } from 'express';
import type { PropuestasDeNegocio } from '../aplicacion/altas.casos-de-uso';
import type { AdministrarNegocios } from '../aplicacion/negocios.casos-de-uso';
import type { IngresoDeOperadores } from '../aplicacion/operadores.casos-de-uso';
import type { AltaConCarta } from '../dominio/alta-de-negocio';
import type { CambioDeNegocio } from '../dominio/negocio';
import {
  autenticacionDeOperador,
  sesionDelOperador,
  tokenDelOperador,
} from './autenticacion-de-operador';

const BASE = '/api/v1/plataforma';

export function rutasDePlataforma(
  ingreso: IngresoDeOperadores,
  negocios: AdministrarNegocios,
  propuestas: PropuestasDeNegocio,
) {
  const rutas = Router();
  const autenticar = autenticacionDeOperador(ingreso);

  rutas.use(BASE, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  rutas.get(`${BASE}/acceso`, (_req, res) => {
    res.json(ingreso.acceso());
  });
  rutas.post(`${BASE}/sesion`, async (req, res) => {
    const { credencial } = req.body as { credencial: string };
    res.status(201).json(await ingreso.ingresar(credencial));
  });
  rutas.get(`${BASE}/sesion`, autenticar, (_req, res) => {
    const { operador, venceEn } = sesionDelOperador(res);
    res.json({ operador, venceEn: venceEn.toISOString() });
  });
  rutas.delete(`${BASE}/sesion`, async (req, res) => {
    await ingreso.cerrar(tokenDelOperador(req));
    res.status(204).end();
  });

  rutas.get(`${BASE}/asistente`, autenticar, async (_req, res) => {
    const { correo } = sesionDelOperador(res).operador;
    res.json(await propuestas.estado({ tipo: 'operador', correo }));
  });
  rutas.post(`${BASE}/propuestas`, autenticar, async (req, res) => {
    const { correo } = sesionDelOperador(res).operador;
    const { descripcion } = req.body as { descripcion: string };
    res.json(await propuestas.proponer({ tipo: 'operador', correo }, descripcion));
  });

  rutas.use(`${BASE}/negocios`, autenticar);
  rutas.get(`${BASE}/negocios`, async (_req, res) => {
    res.json(await negocios.listar());
  });
  rutas.post(`${BASE}/negocios`, async (req, res) => {
    const resultado = await negocios.crear(req.body as AltaConCarta, sesionDelOperador(res));
    res.status(201).json(resultado);
  });
  rutas.patch(`${BASE}/negocios/:id`, async (req, res) => {
    const resultado = await negocios.cambiar(
      req.params.id.toLowerCase(),
      req.body as CambioDeNegocio,
      sesionDelOperador(res),
    );
    res.json(resultado);
  });
  return rutas;
}
