import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  CambioDeEstacion,
  PersonaDeCocina,
  RepositorioDeEstaciones,
} from '../aplicacion/puertos-de-cocina';

const DATOS = { id: true, nombre: true, orden: true, activa: true } as const;

export class RepositorioDeEstacionesPrisma implements RepositorioDeEstaciones {
  async preparar(tx: Transaccion, negocioId: string, exclusivo = false) {
    const db = clienteDe(tx);
    // Los pedidos comparten el bloqueo. Un cambio de estaciones espera a que terminen.
    if (exclusivo) await db.$executeRaw`SELECT pg_advisory_xact_lock(671, hashtext(${negocioId}))`;
    else await db.$executeRaw`SELECT pg_advisory_xact_lock_shared(671, hashtext(${negocioId}))`;
    if ((await db.estacion.count()) === 0)
      await db.estacion.createMany({
        data: [{ negocioId, nombre: 'Cocina', orden: 0 }],
        skipDuplicates: true,
      });
  }

  async asignaciones(tx: Transaccion, seccionIds: string[]) {
    const filas = await clienteDe(tx).seccionEnEstacion.findMany({
      where: { seccionId: { in: seccionIds }, estacion: { activa: true } },
      select: { seccionId: true, estacionId: true },
    });
    return new Map(filas.map(({ seccionId, estacionId }) => [seccionId, estacionId]));
  }

  async principal(tx: Transaccion) {
    return clienteDe(tx).estacion.findFirstOrThrow({
      where: { activa: true },
      orderBy: { orden: 'asc' },
      select: DATOS,
    });
  }

  async configurar(tx: Transaccion) {
    const filas = await clienteDe(tx).estacion.findMany({
      orderBy: { orden: 'asc' },
      select: {
        ...DATOS,
        secciones: { select: { seccionId: true } },
        personal: { select: { personalId: true } },
      },
    });
    return filas.map(({ secciones, personal, ...estacion }) => ({
      ...estacion,
      seccionIds: secciones.map(({ seccionId }) => seccionId),
      personalIds: personal.map(({ personalId }) => personalId),
    }));
  }

  visibles(tx: Transaccion, persona: PersonaDeCocina) {
    return clienteDe(tx).estacion.findMany({
      where: {
        activa: true,
        ...(persona.rol === 'administrador'
          ? {}
          : { personal: { some: { personalId: persona.id } } }),
      },
      select: DATOS,
      orderBy: { orden: 'asc' },
    });
  }

  async crear(tx: Transaccion, negocioId: string, nombre: string) {
    const db = clienteDe(tx);
    await this.verificarNombre(tx, nombre);
    const previa = await db.estacion.findFirst({
      orderBy: { orden: 'desc' },
      select: { orden: true },
    });
    return db.estacion.create({
      data: { negocioId, nombre, orden: (previa?.orden ?? -1) + 1 },
      select: DATOS,
    });
  }

  async cambiar(tx: Transaccion, negocioId: string, id: string, cambio: CambioDeEstacion) {
    const db = clienteDe(tx);
    const { nombre, activa, seccionIds, personalIds } = cambio;
    if (nombre !== undefined) await this.verificarNombre(tx, nombre, id);
    if (nombre !== undefined || activa !== undefined)
      await db.estacion.update({
        where: { negocioId_id: { negocioId, id } },
        data: { nombre, activa },
      });
    for (const seccionId of seccionIds ?? [])
      await db.seccionEnEstacion.upsert({
        where: { negocioId_seccionId: { negocioId, seccionId } },
        create: { negocioId, estacionId: id, seccionId },
        update: { estacionId: id },
      });
    if (personalIds) {
      await db.personalEnEstacion.deleteMany({ where: { estacionId: id } });
      await db.personalEnEstacion.createMany({
        data: personalIds.map((personalId) => ({ negocioId, estacionId: id, personalId })),
      });
    }
  }

  async tienePendientes(tx: Transaccion, estacionId: string) {
    return (
      (await clienteDe(tx).comanda.count({
        where: { estacionId, estado: 'pendiente', pedido: { estado: { not: 'anulado' } } },
        take: 1,
      })) > 0
    );
  }

  async validarPersonal(tx: Transaccion, ids: string[]) {
    return (
      (await clienteDe(tx).personal.count({
        where: { id: { in: ids }, activo: true, rol: 'preparacion' },
      })) === ids.length
    );
  }

  private async verificarNombre(tx: Transaccion, nombre: string, id?: string) {
    const filas = await clienteDe(tx).$queryRaw<{ id: string }[]>`
      SELECT id FROM estaciones WHERE lower(nombre) = lower(${nombre})`;
    if (filas.some((fila) => fila.id !== id))
      throw new ErrorDeDominio(
        'conflicto',
        'nombre-en-uso',
        'Ya existe una estación con ese nombre.',
      );
  }
}
