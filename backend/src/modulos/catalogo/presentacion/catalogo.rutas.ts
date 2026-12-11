import { type RequestHandler, type Response, Router } from 'express';
import type { AdministrarCatalogo } from '../aplicacion/administracion-del-catalogo';

export const BASE_DE_CATALOGO = '/api/v1/negocios/:subdominio/catalogo';
export interface ProteccionDeCatalogo {
  reglas: RequestHandler[];
  negocioAutenticado: (res: Response) => string;
}

export function rutasDeCatalogo(
  operar: AdministrarCatalogo,
  { reglas, negocioAutenticado: negocio }: ProteccionDeCatalogo,
) {
  const rutas = Router();
  const base = BASE_DE_CATALOGO;
  rutas.use(base, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  const id = (valor: string | string[] | undefined) => String(valor).toLowerCase();
  rutas.get(base, ...reglas, async (_req, res) => res.json(await operar.consultar(negocio(res))));
  rutas.post(`${base}/secciones`, ...reglas, async (req, res) => {
    res.status(201).json(await operar.crearSeccion(negocio(res), req.body.nombre));
  });
  rutas.patch(`${base}/secciones/:id`, ...reglas, async (req, res) => {
    res.json(await operar.cambiarSeccion(negocio(res), id(req.params.id), req.body));
  });
  rutas.delete(`${base}/secciones/:id`, ...reglas, async (req, res) => {
    await operar.eliminarSeccion(negocio(res), id(req.params.id));
    res.sendStatus(204);
  });
  rutas.put(`${base}/secciones/orden`, ...reglas, async (req, res) => {
    res.json(await operar.ordenarSecciones(negocio(res), (req.body.ids as string[]).map(id)));
  });
  rutas.put(`${base}/secciones/:id/productos/orden`, ...reglas, async (req, res) => {
    res.json(
      await operar.ordenarProductos(
        negocio(res),
        id(req.params.id),
        (req.body.ids as string[]).map(id),
      ),
    );
  });
  rutas.post(`${base}/productos`, ...reglas, async (req, res) => {
    res.status(201).json(await operar.crearProducto(negocio(res), req.body));
  });
  rutas.put(`${base}/productos/:id`, ...reglas, async (req, res) => {
    res.json(await operar.editarProducto(negocio(res), id(req.params.id), req.body));
  });
  rutas.patch(`${base}/productos/:id`, ...reglas, async (req, res) => {
    res.json(await operar.cambiarProducto(negocio(res), id(req.params.id), req.body));
  });
  rutas.delete(`${base}/productos/:id`, ...reglas, async (req, res) => {
    await operar.eliminarProducto(negocio(res), id(req.params.id));
    res.sendStatus(204);
  });
  for (const [lista, tipo] of [
    ['sabores', 'sabor'],
    ['toppings', 'topping'],
  ] as const) {
    rutas.post(`${base}/${lista}`, ...reglas, async (req, res) => {
      res.status(201).json(await operar.crearOpcion(negocio(res), tipo, req.body));
    });
    rutas.patch(`${base}/${lista}/:id`, ...reglas, async (req, res) => {
      res.json(await operar.cambiarOpcion(negocio(res), tipo, id(req.params.id), req.body));
    });
    rutas.delete(`${base}/${lista}/:id`, ...reglas, async (req, res) => {
      await operar.eliminarOpcion(negocio(res), tipo, id(req.params.id));
      res.sendStatus(204);
    });
  }
  rutas.put(`${base}/tema`, ...reglas, async (req, res) => {
    res.json(await operar.guardarTema(negocio(res), req.body));
  });
  rutas.put(`${base}/tema/portada`, ...reglas, async (req, res) => {
    const { productoId } = req.body as { productoId: string | null };
    res.json(await operar.guardarPortada(negocio(res), productoId?.toLowerCase() ?? null));
  });
  return rutas;
}
