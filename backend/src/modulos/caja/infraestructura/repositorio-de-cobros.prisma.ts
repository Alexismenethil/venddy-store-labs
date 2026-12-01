import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { Prisma } from '../../../generated/prisma/client';
import type { EntradaDeCobro, OperadorDeCaja, RepositorioDeCobros } from '../aplicacion/puertos';
import { numeroDeNota } from '../dominio/operacion';

const CON_PAGOS = { pagos: { orderBy: { medio: 'asc' } } } as const;

function convertir(fila: Prisma.CobroGetPayload<{ include: typeof CON_PAGOS }>) {
  return {
    id: fila.id,
    turnoId: fila.turnoId,
    numero: fila.numero,
    numeroDeNota: numeroDeNota(fila.numero),
    mesa: fila.mesa,
    cajero: fila.cajero,
    totalCentimos: Number(fila.totalCentimos),
    vueltoCentimos: Number(fila.vueltoCentimos),
    creadoEn: fila.creadoEn.toISOString(),
    pagos: fila.pagos.map(({ medio, montoCentimos, recibidoCentimos }) => ({
      medio,
      montoCentimos: Number(montoCentimos),
      ...(recibidoCentimos === null ? {} : { recibidoCentimos: Number(recibidoCentimos) }),
    })),
  };
}

export class RepositorioDeCobrosPrisma implements RepositorioDeCobros {
  async reclamar(tx: Transaccion, negocioId: string, clave: string, huella: string) {
    const db = clienteDe(tx);
    const filas = await db.$executeRaw`
      INSERT INTO claves_de_cobro (negocio_id, clave, huella, vence_en)
      VALUES (${negocioId}::uuid, ${clave}::uuid, ${huella}, clock_timestamp() + interval '24 hours')
      ON CONFLICT (negocio_id, clave) DO UPDATE
      SET cobro_id = NULL, huella = EXCLUDED.huella, vence_en = EXCLUDED.vence_en
      WHERE claves_de_cobro.vence_en <= clock_timestamp()`;
    if (filas === 1) return null;
    return db.claveDeCobro.findUniqueOrThrow({
      where: { negocioId_clave: { negocioId, clave } },
      select: { huella: true, cobroId: true },
    });
  }

  async asignarNumero(tx: Transaccion, negocioId: string) {
    const [fila] = await clienteDe(tx).$queryRaw<{ ultimo: number }[]>`
      INSERT INTO contadores_de_notas (negocio_id, ultimo) VALUES (${negocioId}::uuid, 1)
      ON CONFLICT (negocio_id) DO UPDATE SET ultimo = contadores_de_notas.ultimo + 1 RETURNING ultimo`;
    if (!fila) throw new Error('No se asignó número a la nota.');
    return fila.ultimo;
  }

  async registrar(tx: Transaccion, { negocioId, persona }: OperadorDeCaja, datos: EntradaDeCobro) {
    const { pagos, totalCentimos, vueltoCentimos, ...cobro } = datos;
    const fila = await clienteDe(tx).cobro.create({
      data: {
        ...cobro,
        negocioId,
        cajeroId: persona.id,
        cajero: persona.nombre,
        totalCentimos: BigInt(totalCentimos),
        vueltoCentimos: BigInt(vueltoCentimos),
        pagos: {
          createMany: {
            data: pagos.map(({ medio, montoCentimos, recibidoCentimos }) => ({
              medio,
              montoCentimos: BigInt(montoCentimos),
              recibidoCentimos: recibidoCentimos === undefined ? null : BigInt(recibidoCentimos),
            })),
          },
        },
      },
      include: CON_PAGOS,
    });
    return convertir(fila);
  }

  async completar(tx: Transaccion, negocioId: string, clave: string, cobroId: string) {
    await clienteDe(tx).claveDeCobro.update({
      where: { negocioId_clave: { negocioId, clave } },
      data: { cobroId },
    });
  }

  async buscar(tx: Transaccion, id: string) {
    const fila = await clienteDe(tx).cobro.findFirst({ where: { id }, include: CON_PAGOS });
    return fila ? convertir(fila) : null;
  }

  async listar(tx: Transaccion, turnoId: string) {
    const filas = await clienteDe(tx).cobro.findMany({
      where: { turnoId },
      orderBy: [{ creadoEn: 'desc' }, { numero: 'desc' }],
      include: CON_PAGOS,
    });
    return filas.map(convertir);
  }
}
