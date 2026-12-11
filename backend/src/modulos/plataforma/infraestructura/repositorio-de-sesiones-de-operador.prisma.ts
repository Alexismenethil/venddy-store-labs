import type { ClientePrisma } from '../../../compartido/infraestructura/prisma';
import type { Operador, RepositorioDeSesionesDeOperador } from '../aplicacion/puertos';

export class RepositorioDeSesionesDeOperadorPrisma implements RepositorioDeSesionesDeOperador {
  constructor(private readonly prisma: ClientePrisma) {}

  async crear(operador: Operador, tokenResumen: string, venceEn: Date): Promise<void> {
    await this.prisma.sesionDeOperador.create({
      data: { ...operador, tokenResumen, venceEn },
      select: { id: true },
    });
  }

  async buscarVigente(tokenResumen: string) {
    const sesion = await this.prisma.sesionDeOperador.findUnique({
      where: { tokenResumen, revocadaEn: null, venceEn: { gt: new Date() } },
      select: { id: true, correo: true, nombre: true, venceEn: true },
    });
    if (!sesion) return null;
    const { id, correo, nombre, venceEn } = sesion;
    return { id, operador: { correo, nombre }, venceEn };
  }

  async revocar(id: string): Promise<void> {
    await this.prisma.sesionDeOperador.updateMany({
      where: { id, revocadaEn: null },
      data: { revocadaEn: new Date() },
    });
  }
}
