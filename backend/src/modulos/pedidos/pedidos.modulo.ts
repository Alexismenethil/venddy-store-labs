import { Router } from 'express';
import type { Logger } from 'pino';
import {
  GeneradorDeTokensAleatorios,
  ResumidorSha256,
} from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import type { CanalDeTiempoReal } from '../../compartido/infraestructura/tiempo-real';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { ConsultaDeOferta, ConsultaDeSecciones } from '../catalogo';
import type { ReservaDeExistencias } from '../inventario';
import { AdministrarEstaciones } from './aplicacion/administrar-estaciones.caso-uso';
import { AdministrarMesas } from './aplicacion/administrar-mesas.caso-uso';
import { ConsultarPedidoCasoUso } from './aplicacion/consultar-pedido.caso-uso';
import type { EstacionPrincipal } from './aplicacion/contratos-de-plataforma';
import { CorregirPedido } from './aplicacion/corregir-pedido.caso-uso';
import { OperarCocina } from './aplicacion/operar-cocina.caso-uso';
import type {
  BuscadorDeNegocio,
  IdentificacionDeClientes,
  NotificadorDePedidos,
} from './aplicacion/puertos';
import { RegistrarPedidoCasoUso } from './aplicacion/registrar-pedido.caso-uso';
import { VerificarMesaCasoUso } from './aplicacion/verificar-mesa.caso-uso';
import { ContratosDeCajaPrisma } from './infraestructura/contratos-de-caja.prisma';
import { FirmaDeSeguimientoHmac } from './infraestructura/credenciales';
import { NotificadorEnBitacora } from './infraestructura/notificador-en-bitacora';
import { NotificadorSocketIo } from './infraestructura/notificador-socket-io';
import { PedidosDeClientesPrisma } from './infraestructura/pedidos-de-clientes.prisma';
import { ProductosVendidosPrisma } from './infraestructura/productos-vendidos.prisma';
import { RepositorioDeComandasPrisma } from './infraestructura/repositorio-de-comandas.prisma';
import { RepositorioDeCorreccionesPrisma } from './infraestructura/repositorio-de-correcciones.prisma';
import { RepositorioDeEstacionesPrisma } from './infraestructura/repositorio-de-estaciones.prisma';
import { RepositorioDeMesasPrisma } from './infraestructura/repositorio-de-mesas.prisma';
import { RepositorioDePedidosPrisma } from './infraestructura/repositorio-de-pedidos.prisma';
import { type ProteccionDeCocina, rutasDeCocina } from './presentacion/cocina.rutas';
import {
  type ProteccionDeCorrecciones,
  rutasDeCorrecciones,
} from './presentacion/correcciones.rutas';
import { rutasDeEstaciones } from './presentacion/estaciones.rutas';
import { type ProteccionDeMesas, rutasDeMesas } from './presentacion/mesas-del-negocio.rutas';
import { rutasDePedidos } from './presentacion/pedidos.rutas';

interface Dependencias {
  prisma: ClientePrisma;
  negocios: BuscadorDeNegocio;
  oferta: ConsultaDeOferta;
  secciones: ConsultaDeSecciones;
  proteccionDeCocina?: ProteccionDeCocina;
  proteccionDeCorrecciones?: ProteccionDeCorrecciones;
  existencias: ReservaDeExistencias;
  bitacora: Logger;
  secretoDeSeguimiento: string;
  pedidosPorMinutoPorMesa: number;
  notificador?: NotificadorDePedidos;
  canalDeTiempoReal?: CanalDeTiempoReal;
  proteccionDeMesas?: ProteccionDeMesas;
  clientes?: IdentificacionDeClientes;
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
  const estaciones = new RepositorioDeEstacionesPrisma();
  const resumidor = new ResumidorSha256();
  const firma = new FirmaDeSeguimientoHmac(secretoDeSeguimiento);
  const registro = new NotificadorEnBitacora(bitacora);
  const notificador =
    deps.notificador ??
    (deps.canalDeTiempoReal ? new NotificadorSocketIo(deps.canalDeTiempoReal, registro) : registro);
  const avisarFallo = (pedidoId: string) => bitacora.warn({ pedidoId }, 'aviso-de-pedido-fallido');
  const comandas = new RepositorioDeComandasPrisma();
  const cocina = new OperarCocina(trabajo, estaciones, comandas, notificador, avisarFallo);
  const registrarPedido = new RegistrarPedidoCasoUso({
    negocios,
    trabajo,
    mesas,
    pedidos,
    estaciones,
    oferta,
    existencias,
    resumidor,
    firma,
    notificador,
    clientes: deps.clientes,
    registrarFalloDeAviso: avisarFallo,
  });
  const rutas = Router().use(
    rutasDePedidos({
      verificarMesa: new VerificarMesaCasoUso(negocios, trabajo, mesas),
      consultarPedido: new ConsultarPedidoCasoUso(negocios, trabajo, pedidos, firma),
      registrarPedido,
      resumidor,
      limitePorMesa: pedidosPorMinutoPorMesa,
    }),
  );
  if (deps.proteccionDeMesas)
    rutas.use(
      rutasDeMesas(
        new AdministrarMesas(trabajo, mesas, new GeneradorDeTokensAleatorios(), resumidor),
        deps.proteccionDeMesas,
      ),
    );
  if (deps.proteccionDeMesas)
    rutas.use(
      rutasDeEstaciones(
        new AdministrarEstaciones(trabajo, estaciones, deps.secciones),
        deps.proteccionDeMesas,
      ),
    );
  if (deps.proteccionDeCocina) rutas.use(rutasDeCocina(cocina, deps.proteccionDeCocina));
  if (deps.proteccionDeCorrecciones)
    rutas.use(
      rutasDeCorrecciones(
        new CorregirPedido({
          trabajo,
          comandas,
          pedidos,
          correcciones: new RepositorioDeCorreccionesPrisma(),
          inventario: existencias,
          notificador,
          avisarFallo,
        }),
        deps.proteccionDeCorrecciones,
      ),
    );
  const contratosDeCaja = new ContratosDeCajaPrisma();
  const estacionPrincipal: EstacionPrincipal = {
    async crear(tx, negocioId) {
      await estaciones.crear(tx, negocioId, 'Cocina');
    },
  };
  return {
    registrarPedido,
    rutas,
    cocina,
    cuentasPorCobrar: contratosDeCaja,
    cierreDePedidos: contratosDeCaja,
    productosVendidos: new ProductosVendidosPrisma(),
    pedidosDeClientes: new PedidosDeClientesPrisma(firma),
    estacionPrincipal,
  };
}
