import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { CambioDeMesa, MesasAdministrables } from '../aplicacion/administrar-mesas.caso-uso';
import type { RepositorioDeMesas } from '../aplicacion/puertos';

export class RepositorioDeMesasPrisma implements RepositorioDeMesas, MesasAdministrables {
  buscar(transaccion: Transaccion, resumen: string) {
    return clienteDe(transaccion).mesa.findFirst({
      where: { tokenResumen: resumen, activa: true },
      select: { id: true, nombre: true },
    });
  }

  listar(tx: Transaccion) {
    return clienteDe(tx).mesa.findMany({ select: VISIBLE });
  }

  crear(tx: Transaccion, datos: { negocioId: string; nombre: string; tokenResumen: string }) {
    return traducirConflicto(() => clienteDe(tx).mesa.create({ data: datos, select: VISIBLE }));
  }

  async actualizar(tx: Transaccion, id: string, cambio: CambioDeMesa & { tokenResumen?: string }) {
    const [mesa] = await traducirConflicto(() =>
      clienteDe(tx).mesa.updateManyAndReturn({
        where: { id },
        data: cambio,
        select: VISIBLE,
      }),
    );
    return mesa ?? null;
  }
}

const VISIBLE = { id: true, nombre: true, activa: true } as const;

async function traducirConflicto<T>(escribir: () => Promise<T>): Promise<T> {
  try {
    return await escribir();
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      throw new ErrorDeDominio('conflicto', 'nombre-en-uso', 'Ya existe una mesa con ese nombre.');
    }
    throw error;
  }
}
