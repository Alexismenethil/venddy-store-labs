import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { CambioDePersona, Credencial, RepositorioDePersonal } from '../aplicacion/puertos';
import { intentosPermitidos, minutosDeBloqueo, type Rol } from '../dominio/acceso';

const visible = { id: true, nombre: true, rol: true, activo: true, bloqueadoHasta: true } as const;

export class RepositorioDePersonalPrisma implements RepositorioDePersonal {
  listar(tx: Transaccion, soloActivos = false) {
    return clienteDe(tx).personal.findMany({
      where: soloActivos ? { activo: true } : {},
      select: visible,
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
    });
  }

  async credencial(tx: Transaccion, id: string, bloquear = false): Promise<Credencial | null> {
    const db = clienteDe(tx);
    if (bloquear) await db.$queryRaw`SELECT id FROM personal WHERE id = ${id}::uuid FOR UPDATE`;
    return db.personal.findUnique({ where: { id }, select: { ...visible, pinResumen: true } });
  }

  async registrarFallo(tx: Transaccion, id: string) {
    await clienteDe(tx).$executeRaw`
      UPDATE personal
      SET intentos_fallidos = CASE WHEN bloqueado_hasta <= clock_timestamp() THEN 1 ELSE intentos_fallidos + 1 END,
          bloqueado_hasta = CASE
            WHEN bloqueado_hasta > clock_timestamp() THEN bloqueado_hasta
            WHEN bloqueado_hasta <= clock_timestamp() THEN NULL
            WHEN intentos_fallidos + 1 >= ${intentosPermitidos}
              THEN clock_timestamp() + ${minutosDeBloqueo} * interval '1 minute'
            ELSE NULL END
      WHERE id = ${id}::uuid`;
  }

  async reiniciarIntentos(tx: Transaccion, id: string) {
    await clienteDe(tx).personal.update({
      where: { id },
      data: { intentosFallidos: 0, bloqueadoHasta: null },
    });
  }

  crear(
    tx: Transaccion,
    datos: { negocioId: string; nombre: string; rol: Rol; pinResumen: string },
  ) {
    return traducirDuplicado(() => clienteDe(tx).personal.create({ data: datos, select: visible }));
  }

  cambiar(tx: Transaccion, id: string, cambio: CambioDePersona) {
    return traducirDuplicado(() =>
      clienteDe(tx).personal.update({ where: { id }, data: cambio, select: visible }),
    );
  }

  async bloquearAdministradores(tx: Transaccion): Promise<number> {
    const personas = await clienteDe(tx).$queryRaw<{ id: string }[]>`
      SELECT id FROM personal WHERE activo AND rol = 'administrador' ORDER BY id FOR UPDATE`;
    return personas.length;
  }

  async restablecerPin(tx: Transaccion, id: string, pinResumen: string) {
    await clienteDe(tx).personal.update({
      where: { id },
      data: { pinResumen, intentosFallidos: 0, bloqueadoHasta: null },
    });
  }
}

async function traducirDuplicado<T>(escribir: () => Promise<T>): Promise<T> {
  try {
    return await escribir();
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      throw new ErrorDeDominio(
        'conflicto',
        'nombre-en-uso',
        'Ya existe una persona con ese nombre.',
      );
    }
    throw error;
  }
}
