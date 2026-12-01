import type { Resumidor } from '../../../compartido/aplicacion/credenciales';
import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { CierreDePedidos, CuentasPorCobrar } from '../../pedidos';
import { type PagoDeCobro, validarPagos } from '../dominio/operacion';
import type {
  CobroGuardado,
  OperadorDeCaja,
  RepositorioDeCobros,
  RepositorioDeTurnos,
} from './puertos';
import { turnoAbierto } from './turno.casos-de-uso';

export interface SolicitudDeCobro {
  pedidoIds: string[];
  totalCentimos: number;
  pagos: PagoDeCobro[];
}

const LEYENDA =
  'Nota de venta interna. Documento sin validez tributaria; no reemplaza un comprobante electrónico.';

interface Dependencias {
  trabajo: UnidadDeTrabajo;
  turnos: RepositorioDeTurnos;
  cobros: RepositorioDeCobros;
  cuentas: CuentasPorCobrar;
  cierre: CierreDePedidos;
  resumidor: Resumidor;
}

export class OperarCobros {
  constructor(private readonly deps: Dependencias) {}

  cuentas(negocioId: string) {
    return this.deps.trabajo.ejecutar(negocioId, async (tx) => {
      const pedidos = await this.deps.cuentas.listar(tx);
      const agrupadas = new Map<
        string,
        {
          mesaId: string;
          mesa: string;
          totalCentimos: number;
          recibidoEn: string;
          pedidos: (typeof pedidos)[number]['pedido'][];
        }
      >();
      for (const { mesaId, pedido } of pedidos) {
        const cuenta = agrupadas.get(mesaId) ?? {
          mesaId,
          mesa: pedido.mesa,
          totalCentimos: 0,
          recibidoEn: pedido.recibidoEn,
          pedidos: [],
        };
        cuenta.pedidos.push(pedido);
        cuenta.totalCentimos += pedido.totalCentimos;
        agrupadas.set(mesaId, cuenta);
      }
      return { cuentas: [...agrupadas.values()] };
    });
  }

  registrar(acceso: OperadorDeCaja, clave: string, solicitud: SolicitudDeCobro) {
    const { negocioId } = acceso;
    const { trabajo, turnos, cobros, cierre, resumidor } = this.deps;
    const { pedidoIds, totalCentimos, pagos } = solicitud;
    const huella = resumidor.resumir(
      JSON.stringify({
        pedidoIds: [...pedidoIds].sort(),
        totalCentimos,
        pagos: [...pagos]
          .sort((a, b) => a.medio.localeCompare(b.medio))
          .map(({ medio, montoCentimos, recibidoCentimos }) => ({
            medio,
            montoCentimos,
            recibidoCentimos,
          })),
      }),
    );

    return trabajo.ejecutar(negocioId, async (tx) => {
      const previa = await cobros.reclamar(tx, negocioId, clave, huella);
      if (previa) {
        if (previa.huella !== huella)
          throw new ErrorDeDominio(
            'conflicto',
            'clave-de-idempotencia-reutilizada',
            'La clave corresponde a otro cobro.',
          );
        const existente = previa.cobroId && (await cobros.buscar(tx, previa.cobroId));
        if (!existente) throw new Error('La clave confirmada carece de cobro.');
        return { nuevo: false, nota: await this.construirNota(tx, existente) };
      }

      const turnoId = await turnoAbierto(tx, turnos);
      const pedidos = await cierre.bloquearParaCobro(tx, pedidoIds);
      if (pedidos.length !== pedidoIds.length)
        throw new ErrorDeDominio(
          'no-encontrado',
          'pedido-no-encontrado',
          'No se encontró algún pedido de la cuenta.',
        );
      if (pedidos.some(({ estado }) => estado === 'anulado'))
        throw new ErrorDeDominio(
          'conflicto',
          'pedido-anulado',
          'Un pedido de la cuenta fue anulado.',
        );
      if (pedidos.some(({ cobroId }) => cobroId !== null))
        throw new ErrorDeDominio(
          'conflicto',
          'pedido-cobrado',
          'Un pedido de la cuenta ya se cobró.',
        );
      const primero = pedidos[0];
      if (!primero || pedidos.some(({ mesaId }) => mesaId !== primero.mesaId))
        throw new ErrorDeDominio(
          'regla-incumplida',
          'cuenta-no-valida',
          'Selecciona solo pedidos de una misma mesa.',
        );
      const actual = pedidos.reduce((suma, pedido) => suma + pedido.totalCentimos, 0);
      if (actual !== totalCentimos)
        throw new ErrorDeDominio(
          'conflicto',
          'importe-cambiado',
          'El importe de la cuenta cambió. Revísala antes de volver a cobrar.',
        );
      const vueltoCentimos = validarPagos(actual, pagos);
      const numero = await cobros.asignarNumero(tx, negocioId);
      const cobro = await cobros.registrar(tx, acceso, {
        turnoId,
        numero,
        mesa: primero.mesa,
        totalCentimos: actual,
        vueltoCentimos,
        pagos,
      });
      await cierre.marcarCobrados(tx, pedidoIds, cobro.id);
      await cobros.completar(tx, negocioId, clave, cobro.id);
      return { nuevo: true, nota: await this.construirNota(tx, cobro) };
    });
  }

  listar(negocioId: string) {
    const { trabajo, turnos, cobros } = this.deps;
    return trabajo.ejecutar(negocioId, async (tx) => {
      const turnoId = await turnos.turnoParaReimprimir(tx);
      return { cobros: turnoId ? await cobros.listar(tx, turnoId) : [] };
    });
  }

  nota(negocioId: string, id: string) {
    return this.deps.trabajo.ejecutar(negocioId, async (tx) => {
      const cobro = await this.deps.cobros.buscar(tx, id);
      if (!cobro)
        throw new ErrorDeDominio(
          'no-encontrado',
          'cobro-no-encontrado',
          'No se encontró la nota de este cobro.',
        );
      return this.construirNota(tx, cobro);
    });
  }

  private async construirNota(tx: Transaccion, cobro: CobroGuardado) {
    const pedidos = (await this.deps.cuentas.delCobro(tx, cobro.id)).map(
      ({ id, numero, lineas }) => ({ id, numero, lineas }),
    );
    return { ...cobro, pedidos, leyenda: LEYENDA };
  }
}
