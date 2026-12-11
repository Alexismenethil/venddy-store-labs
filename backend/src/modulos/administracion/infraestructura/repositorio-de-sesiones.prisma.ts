import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { RepositorioDeSesiones, SesionVigente } from '../aplicacion/puertos';

export class RepositorioDeSesionesPrisma implements RepositorioDeSesiones {
  async crear(
    tx: Transaccion,
    negocioId: string,
    personalId: string,
    tokenResumen: string,
    venceEn: Date,
  ) {
    await clienteDe(tx).sesionDePersonal.create({
      data: { negocioId, personalId, tokenResumen, venceEn },
    });
  }

  buscar(tx: Transaccion, tokenResumen: string): Promise<SesionVigente | null> {
    return clienteDe(tx).sesionDePersonal.findFirst({
      where: {
        tokenResumen,
        revocadaEn: null,
        venceEn: { gt: new Date() },
        persona: { activo: true },
      },
      select: {
        id: true,
        venceEn: true,
        persona: { select: { id: true, nombre: true, rol: true } },
      },
    });
  }

  async revocar(tx: Transaccion, id: string) {
    await clienteDe(tx).sesionDePersonal.updateMany({
      where: { id, revocadaEn: null },
      data: { revocadaEn: new Date() },
    });
  }

  async revocarDePersona(tx: Transaccion, personalId: string) {
    await clienteDe(tx).sesionDePersonal.updateMany({
      where: { personalId, revocadaEn: null },
      data: { revocadaEn: new Date() },
    });
  }

  async revocarDelNegocio(tx: Transaccion, negocioId: string) {
    const ahora = new Date();
    await clienteDe(tx).sesionDePersonal.updateMany({
      where: { negocioId, revocadaEn: null, venceEn: { gt: ahora } },
      data: { revocadaEn: ahora },
    });
  }
}
