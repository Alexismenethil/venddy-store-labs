import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { arqueo } from '../dominio/operacion';
import type { OperadorDeCaja, RepositorioDeTurnos, SolicitudDeMovimiento } from './puertos';

export async function turnoAbierto(tx: Transaccion, turnos: RepositorioDeTurnos) {
  const id = await turnos.abierto(tx, true);
  if (!id)
    throw new ErrorDeDominio('conflicto', 'turno-cerrado', 'Abre un turno para operar la caja.');
  return id;
}

export class OperarTurno {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly turnos: RepositorioDeTurnos,
  ) {}

  consultar(negocioId: string) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      const id = await this.turnos.abierto(tx, false);
      return id ? this.turnos.resumen(tx, id) : null;
    });
  }

  abrir(acceso: OperadorDeCaja, fondo: number) {
    return this.trabajo.ejecutar(acceso.negocioId, async (tx) => {
      const id = await this.turnos.abrir(tx, acceso, fondo);
      if (!id)
        throw new ErrorDeDominio(
          'conflicto',
          'turno-abierto',
          'Ya hay un turno abierto en este negocio.',
        );
      return this.turnos.resumen(tx, id);
    });
  }

  mover(acceso: OperadorDeCaja, movimiento: SolicitudDeMovimiento) {
    return this.trabajo.ejecutar(acceso.negocioId, async (tx) => {
      const id = await turnoAbierto(tx, this.turnos);
      const turno = await this.turnos.resumen(tx, id);
      if (movimiento.tipo === 'retiro' && movimiento.montoCentimos > turno.efectivoEsperadoCentimos)
        throw new ErrorDeDominio(
          'regla-incumplida',
          'efectivo-insuficiente',
          'No hay suficiente efectivo para este retiro.',
        );
      return this.turnos.mover(tx, acceso, id, {
        ...movimiento,
        concepto: movimiento.concepto.trim(),
      });
    });
  }

  cerrar(acceso: OperadorDeCaja, contadoCentimos: number, observacion = '') {
    return this.trabajo.ejecutar(acceso.negocioId, async (tx) => {
      const id = await turnoAbierto(tx, this.turnos);
      const turno = await this.turnos.resumen(tx, id);
      return this.turnos.cerrar(tx, acceso.persona.id, {
        turnoId: id,
        ...arqueo(turno.efectivoEsperadoCentimos, contadoCentimos, observacion),
        totalesPorMedio: turno.totalesPorMedio,
      });
    });
  }
}
