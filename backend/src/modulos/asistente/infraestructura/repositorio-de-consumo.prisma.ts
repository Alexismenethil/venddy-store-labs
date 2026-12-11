import type { ClientePrisma } from '../../../compartido/infraestructura/prisma';
import type { RepositorioDeConsumo } from '../aplicacion/puertos';

export class RepositorioDeConsumoPrisma implements RepositorioDeConsumo {
  constructor(private readonly prisma: ClientePrisma) {}

  async tomar(clave: string, fecha: string, limite: number) {
    const filas = await this.prisma.$queryRaw<{ usadas: number }[]>`
      INSERT INTO consumos_de_ia (ambito, fecha, usadas)
      VALUES (${clave}, ${fecha}::date, 1)
      ON CONFLICT (ambito, fecha) DO UPDATE
        SET usadas = consumos_de_ia.usadas + 1, actualizado_en = now()
        WHERE consumos_de_ia.usadas < ${limite}
      RETURNING usadas`;
    return filas[0]?.usadas ?? null;
  }

  async devolver(clave: string, fecha: string) {
    await this.prisma.$executeRaw`
      UPDATE consumos_de_ia SET usadas = usadas - 1, actualizado_en = now()
      WHERE ambito = ${clave} AND fecha = ${fecha}::date AND usadas > 0`;
  }

  async usadas(clave: string, fecha: string) {
    const fila = await this.prisma.consumoDeIa.findUnique({
      where: { ambito_fecha: { ambito: clave, fecha: new Date(`${fecha}T00:00:00Z`) } },
      select: { usadas: true },
    });
    return fila?.usadas ?? 0;
  }
}
