import { type Request, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Resumidor } from '../../../compartido/aplicacion/credenciales';
import { crearProblema, ProblemaHttp } from '../../../compartido/presentacion/problema';
import type { ConsultarPedidoCasoUso } from '../aplicacion/consultar-pedido.caso-uso';
import type { RegistrarPedidoCasoUso } from '../aplicacion/registrar-pedido.caso-uso';
import type { VerificarMesaCasoUso } from '../aplicacion/verificar-mesa.caso-uso';
import { mesaNoValida } from '../dominio/mesa';
import { type Consumo, type LineaSolicitada, PedidoRechazado } from '../dominio/pedido';

const BASE = '/api/v1/negocios/:subdominio';

interface Dependencias {
  verificarMesa: VerificarMesaCasoUso;
  registrarPedido: RegistrarPedidoCasoUso;
  consultarPedido: ConsultarPedidoCasoUso;
  resumidor: Resumidor;
  limitePorMesa: number;
}

export function rutasDePedidos(dependencias: Dependencias) {
  const { verificarMesa, registrarPedido, consultarPedido, resumidor, limitePorMesa } =
    dependencias;
  const rutas = Router();

  function resumirToken(req: Request) {
    const token = credencial(req);
    if (!token) throw mesaNoValida();
    return resumidor.resumir(token);
  }

  const limitar = rateLimit({
    windowMs: 60_000,
    limit: limitePorMesa,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => `${req.params.subdominio}:${resumirToken(req)}`,
    handler: (_req, _res, next) =>
      next(
        new ProblemaHttp({
          estado: 429,
          codigo: 'demasiados-pedidos',
          titulo: 'Demasiados pedidos',
          detalle: 'La mesa alcanzó su límite por minuto. Intenta de nuevo en unos segundos.',
        }),
      ),
  });

  rutas.get(`${BASE}/mesa`, async (req, res) => {
    const mesa = await verificarMesa.ejecutar(req.params.subdominio, resumirToken(req));
    res.set('cache-control', 'no-store').json(mesa);
  });
  rutas.post(`${BASE}/pedidos`, limitar, async (req, res) => {
    const { lineas, cliente, consumo } = req.body as {
      lineas: LineaSolicitada[];
      cliente: { nombre: string };
      consumo: Consumo;
    };
    try {
      const { nuevo, pedido } = await registrarPedido.ejecutar({
        subdominio: String(req.params.subdominio),
        resumenDeMesa: resumirToken(req),
        clave: String(req.get('Idempotency-Key')).toLowerCase(),
        cliente,
        consumo,
        sesionDeCliente: /^[A-Za-z0-9_-]{43}$/.exec(req.get('sesion-de-cliente') ?? '')?.[0],
        lineas: lineas.map((linea) => ({
          ...linea,
          productoId: linea.productoId.toLowerCase(),
          tamanoId: linea.tamanoId.toLowerCase(),
          saborIds: linea.saborIds.map((id) => id.toLowerCase()),
          toppingIds: linea.toppingIds.map((id) => id.toLowerCase()),
        })),
      });
      if (nuevo) res.location(`/api/v1/negocios/${req.params.subdominio}/pedidos/${pedido.id}`);
      res
        .set('cache-control', 'no-store')
        .status(nuevo ? 201 : 200)
        .json(pedido);
    } catch (error) {
      if (!(error instanceof PedidoRechazado)) throw error;
      const problema = crearProblema(
        {
          estado: 422,
          codigo: error.codigo,
          titulo: 'Pedido rechazado',
          detalle: error.message,
        },
        String(req.id),
      );
      res
        .status(422)
        .type('application/problem+json')
        .json({ ...problema, lineas: error.lineas });
    }
  });

  rutas.get(`${BASE}/pedidos/:id`, async (req, res) => {
    const pedido = await consultarPedido.ejecutar(
      req.params.subdominio,
      req.params.id.toLowerCase(),
      credencial(req),
    );
    res.set('cache-control', 'no-store').json(pedido);
  });
  return rutas;
}

function credencial(req: Request): string {
  return /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(req.get('authorization') ?? '')?.[1] ?? '';
}
