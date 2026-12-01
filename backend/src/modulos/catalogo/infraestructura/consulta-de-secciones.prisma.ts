import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { ConsultaDeSecciones } from '../aplicacion/consulta-de-secciones';

export class ConsultaDeSeccionesPrisma implements ConsultaDeSecciones {
  listar(transaccion: Transaccion) {
    return clienteDe(transaccion).seccion.findMany({
      select: { id: true, nombre: true },
      orderBy: [{ orden: 'asc' }, { id: 'asc' }],
    });
  }
}
