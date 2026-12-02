import { type Request, type RequestHandler, type Response, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { ProblemaHttp } from '../../../compartido/presentacion/problema';
import type { ClientesDelNegocio } from '../aplicacion/clientes-del-negocio.caso-uso';
import type { CuentasDeClientes } from '../aplicacion/cuentas-de-clientes.casos-de-uso';

const BASE = '/api/v1/negocios/:subdominio/clientes';

export interface ProteccionDeClientes {
  reglas: RequestHandler[];
  negocioAutenticado: (res: Response) => string;
}

const subdominio = (req: Request) => String(req.params.subdominio);
const token = (req: Request) =>
  /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(req.get('authorization') ?? '')?.[1] ?? '';

export function rutasDeClientes(
  cuentas: CuentasDeClientes,
  lista: ClientesDelNegocio,
  { reglas, negocioAutenticado }: ProteccionDeClientes,
) {
  const rutas = Router();
  const limitarIngresos = rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(
        new ProblemaHttp({
          estado: 429,
          codigo: 'demasiadas-solicitudes',
          titulo: 'Demasiadas solicitudes',
          detalle: 'Espera un momento antes de volver a entrar.',
        }),
      ),
  });

  rutas.use(BASE, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  rutas.get(`${BASE}/acceso`, async (req, res) => {
    res.json(await cuentas.acceso(subdominio(req)));
  });
  rutas.post(`${BASE}/sesion`, limitarIngresos, async (req, res) => {
    const { credencial } = req.body as { credencial: string };
    res.status(201).json(await cuentas.ingresar(subdominio(req), credencial));
  });
  rutas.get(`${BASE}/sesion`, async (req, res) => {
    res.json(await cuentas.consultar(subdominio(req), token(req)));
  });
  rutas.delete(`${BASE}/sesion`, async (req, res) => {
    await cuentas.cerrar(subdominio(req), token(req));
    res.status(204).end();
  });
  rutas.get(`${BASE}/sesion/pedidos`, async (req, res) => {
    res.json(await cuentas.historial(subdominio(req), token(req)));
  });
  rutas.get(BASE, ...reglas, async (req, res) => {
    const { buscar, pagina, tamano } = req.query;
    res.json(
      await lista.listar(negocioAutenticado(res), {
        buscar: typeof buscar === 'string' ? buscar : undefined,
        numero: pagina === undefined ? undefined : Number(pagina),
        tamano: tamano === undefined ? undefined : Number(tamano),
      }),
    );
  });
  return rutas;
}
