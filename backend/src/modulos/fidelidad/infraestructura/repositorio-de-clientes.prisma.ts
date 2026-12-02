import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type {
  PaginaPedida,
  RepositorioDeClientes,
  RepositorioDeSesionesDeCliente,
} from '../aplicacion/puertos';
import type { Identidad } from '../dominio/cliente';

const DATOS = { id: true, nombre: true, correo: true, foto: true } as const;
const FICHA = { ...DATOS, registradoEn: true, ultimoIngresoEn: true } as const;

const fichaDe = ({
  registradoEn,
  ultimoIngresoEn,
  ...cliente
}: {
  id: string;
  nombre: string;
  correo: string;
  foto: string | null;
  registradoEn: Date;
  ultimoIngresoEn: Date;
}) => ({
  ...cliente,
  registradoEn: registradoEn.toISOString(),
  ultimoIngresoEn: ultimoIngresoEn.toISOString(),
});

export class RepositorioDeClientesPrisma implements RepositorioDeClientes {
  guardar(tx: Transaccion, negocioId: string, identidad: Identidad) {
    const { proveedor, sujeto, correo, nombre, foto } = identidad;
    return clienteDe(tx).cliente.upsert({
      where: { negocioId_proveedor_sujeto: { negocioId, proveedor, sujeto } },
      create: { negocioId, proveedor, sujeto, correo, nombre, foto },
      update: { correo, nombre, foto, ultimoIngresoEn: new Date() },
      select: DATOS,
    });
  }

  async listar(tx: Transaccion, buscar: string | undefined, { numero, tamano }: PaginaPedida) {
    const db = clienteDe(tx);
    const where = buscar
      ? {
          OR: [
            { nombre: { contains: buscar, mode: 'insensitive' as const } },
            { correo: { contains: buscar, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [filas, total] = await Promise.all([
      db.cliente.findMany({
        where,
        orderBy: [{ ultimoIngresoEn: 'desc' }, { id: 'desc' }],
        skip: (numero - 1) * tamano,
        take: tamano,
        select: FICHA,
      }),
      db.cliente.count({ where }),
    ]);
    return { fichas: filas.map(fichaDe), total };
  }

  async fichas(tx: Transaccion, ids: readonly string[]) {
    if (ids.length === 0) return [];
    const filas = await clienteDe(tx).cliente.findMany({
      where: { id: { in: [...ids] } },
      select: FICHA,
    });
    return filas.map(fichaDe);
  }

  async contar(tx: Transaccion, nuevosDesde: Date) {
    const db = clienteDe(tx);
    const total = await db.cliente.count();
    const nuevos = await db.cliente.count({ where: { registradoEn: { gte: nuevosDesde } } });
    return { total, nuevos };
  }
}

export class RepositorioDeSesionesDeClientePrisma implements RepositorioDeSesionesDeCliente {
  async crear(
    tx: Transaccion,
    negocioId: string,
    clienteId: string,
    tokenResumen: string,
    venceEn: Date,
  ) {
    await clienteDe(tx).sesionDeCliente.create({
      data: { negocioId, clienteId, tokenResumen, venceEn },
    });
  }

  buscar(tx: Transaccion, tokenResumen: string) {
    return clienteDe(tx).sesionDeCliente.findFirst({
      where: { tokenResumen, revocadaEn: null, venceEn: { gt: new Date() } },
      select: { id: true, venceEn: true, cliente: { select: DATOS } },
    });
  }

  async revocar(tx: Transaccion, id: string) {
    await clienteDe(tx).sesionDeCliente.updateMany({
      where: { id, revocadaEn: null },
      data: { revocadaEn: new Date() },
    });
  }
}
