import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { RepositorioDeMesas } from '../aplicacion/puertos';

export class RepositorioDeMesasPrisma implements RepositorioDeMesas {
  buscar(transaccion: Transaccion, resumen: string) {
    return clienteDe(transaccion).mesa.findFirst({
      where: { tokenResumen: resumen, activa: true },
      select: { id: true, nombre: true },
    });
  }
}
