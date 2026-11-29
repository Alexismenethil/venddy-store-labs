import type { Logger } from 'pino';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { ConsultaDeOferta } from '../catalogo';
import type { ReservaDeExistencias } from '../inventario';
import { ConsultarPedidoCasoUso } from './aplicacion/consultar-pedido.caso-uso';
import type { BuscadorDeNegocio, NotificadorDePedidos } from './aplicacion/puertos';
import { RegistrarPedidoCasoUso } from './aplicacion/registrar-pedido.caso-uso';
import { VerificarMesaCasoUso } from './aplicacion/verificar-mesa.caso-uso';
import { FirmaDeSeguimientoHmac, ResumidorSha256 } from './infraestructura/credenciales';
import { NotificadorEnBitacora } from './infraestructura/notificador-en-bitacora';
import { RepositorioDeMesasPrisma } from './infraestructura/repositorio-de-mesas.prisma';
import { RepositorioDePedidosPrisma } from './infraestructura/repositorio-de-pedidos.prisma';
import { rutasDePedidos } from './presentacion/pedidos.rutas';

interface Dependencias {
  prisma: ClientePrisma;
  negocios: BuscadorDeNegocio;
  oferta: ConsultaDeOferta;
  existencias: ReservaDeExistencias;
  bitacora: Logger;
  secretoDeSeguimiento: string;
  pedidosPorMinutoPorMesa: number;
  notificador?: NotificadorDePedidos;
}

export function crearModuloPedidos(deps: Dependencias) {
  const {
    prisma,
    negocios,
    oferta,
    existencias,
    bitacora,
    secretoDeSeguimiento,
    pedidosPorMinutoPorMesa,
  } = deps;
  const trabajo = new UnidadDeTrabajoPrisma(prisma);
  const mesas = new RepositorioDeMesasPrisma();
  const pedidos = new RepositorioDePedidosPrisma();
  const resumidor = new ResumidorSha256();
  const firma = new FirmaDeSeguimientoHmac(secretoDeSeguimiento);
  const registrarPedido = new RegistrarPedidoCasoUso({
    negocios,
    trabajo,
    mesas,
    pedidos,
    oferta,
    existencias,
    resumidor,
    firma,
    notificador: deps.notificador ?? new NotificadorEnBitacora(bitacora),
    registrarFalloDeAviso: (pedidoId) => bitacora.warn({ pedidoId }, 'aviso-de-pedido-fallido'),
  });
  return {
    registrarPedido,
    rutas: rutasDePedidos({
      verificarMesa: new VerificarMesaCasoUso(negocios, trabajo, mesas),
      consultarPedido: new ConsultarPedidoCasoUso(negocios, trabajo, pedidos, firma),
      registrarPedido,
      resumidor,
      limitePorMesa: pedidosPorMinutoPorMesa,
    }),
  };
}
