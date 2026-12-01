import type { Resumidor } from '../../../compartido/aplicacion/credenciales';
import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { ConsultaDeOferta } from '../../catalogo';
import type { ReservaDeExistencias } from '../../inventario';
import { mesaNoValida } from '../dominio/mesa';
import {
  type Consumo,
  type LineaSolicitada,
  nombreDelCliente,
  Pedido,
  PedidoRechazado,
} from '../dominio/pedido';
import type {
  BuscadorDeNegocio,
  FirmaDeSeguimiento,
  IdentificacionDeClientes,
  NotificadorDePedidos,
  RepositorioDeMesas,
  RepositorioDePedidos,
} from './puertos';
import type { RepositorioDeEstaciones } from './puertos-de-cocina';
import { negocioNoEncontrado } from './verificar-mesa.caso-uso';

interface Dependencias {
  negocios: BuscadorDeNegocio;
  trabajo: UnidadDeTrabajo;
  mesas: RepositorioDeMesas;
  pedidos: RepositorioDePedidos;
  estaciones: RepositorioDeEstaciones;
  oferta: ConsultaDeOferta;
  existencias: ReservaDeExistencias;
  resumidor: Resumidor;
  firma: FirmaDeSeguimiento;
  notificador: NotificadorDePedidos;
  clientes?: IdentificacionDeClientes;
  registrarFalloDeAviso: (pedidoId: string) => void;
}

export interface SolicitudDeRegistro {
  subdominio: string;
  resumenDeMesa: string;
  clave: string;
  lineas: LineaSolicitada[];
  cliente: { nombre: string };
  consumo: Consumo;
  sesionDeCliente?: string;
}

export class RegistrarPedidoCasoUso {
  constructor(private readonly dependencias: Dependencias) {}

  async ejecutar(solicitud: SolicitudDeRegistro) {
    const { subdominio, resumenDeMesa, clave, lineas, consumo, sesionDeCliente } = solicitud;
    const {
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
      registrarFalloDeAviso,
    } = this.dependencias;
    const negocio = await negocios.ejecutar(subdominio);
    if (!negocio) throw negocioNoEncontrado();
    const clienteId =
      sesionDeCliente && this.dependencias.clientes
        ? await this.dependencias.clientes.identificar(negocio.id, sesionDeCliente)
        : null;
    const cliente = { nombre: nombreDelCliente(solicitud.cliente.nombre), consumo, clienteId };

    const { nuevo, pedido, comandas } = await trabajo.ejecutar(negocio.id, async (tx) => {
      const mesa = await mesas.buscar(tx, resumenDeMesa);
      if (!mesa) throw mesaNoValida();
      const huella = resumidor.resumir(
        JSON.stringify({ mesa: mesa.id, ...cliente, lineas: lineas.map(canonica) }),
      );
      const anterior = await pedidos.reclamar(tx, negocio.id, clave, huella);
      if (anterior) {
        if (anterior.huella !== huella)
          throw new ErrorDeDominio(
            'conflicto',
            'clave-de-idempotencia-reutilizada',
            'La clave pertenece a otro contenido de pedido.',
          );
        const copia = anterior.pedidoId && (await pedidos.buscar(tx, anterior.pedidoId));
        if (!copia) throw new Error('La clave confirmada carece de pedido.');
        return { nuevo: false, pedido: copia, comandas: [] };
      }

      const productos = await oferta.leer(tx, [
        ...new Set(lineas.map(({ productoId }) => productoId)),
      ]);
      const preparado = Pedido.crear(lineas, productos);
      const descuento = await existencias.descontar(
        tx,
        preparado.lineas.map(({ indice, productoId, cantidad, toppings }) => ({
          indice,
          productoId,
          cantidad,
          toppingIds: toppings.map(({ id }) => id),
        })),
      );
      if ('faltantes' in descuento)
        throw new PedidoRechazado(
          descuento.faltantes.map((indice) => ({ indice, motivo: 'stock-insuficiente' })),
        );
      await estaciones.preparar(tx, negocio.id);
      const principal = await estaciones.principal(tx);
      const asignaciones = await estaciones.asignaciones(
        tx,
        [...productos.values()].map(({ seccionId }) => seccionId),
      );
      const ubicaciones = new Map(
        [...productos.values()].map(({ id, seccionId, foto }) => [
          id,
          { estacionId: asignaciones.get(seccionId) ?? principal.id, foto },
        ]),
      );
      const { pedido: registrado, comandas } = await pedidos.guardar(
        tx,
        negocio.id,
        mesa,
        preparado,
        ubicaciones,
        cliente,
      );
      await existencias.registrar(
        tx,
        negocio.id,
        registrado.id,
        registrado.numero,
        descuento.movimientos,
      );
      await pedidos.completar(tx, negocio.id, clave, registrado.id);
      return { nuevo: true, pedido: registrado, comandas };
    });

    if (nuevo) {
      try {
        await notificador.pedidoRegistrado({
          negocioId: negocio.id,
          pedidoId: pedido.id,
          numero: pedido.numero,
          mesa: pedido.mesa,
          comandas,
        });
      } catch {
        registrarFalloDeAviso(pedido.id);
      }
    }
    return { nuevo, pedido: { ...pedido, seguimiento: firma.firmar(negocio.id, pedido.id) } };
  }
}

function canonica({ productoId, tamanoId, cantidad, saborIds, toppingIds, nota }: LineaSolicitada) {
  return {
    productoId,
    tamanoId,
    cantidad,
    saborIds: [...saborIds].sort(),
    toppingIds: [...toppingIds].sort(),
    nota,
  };
}
