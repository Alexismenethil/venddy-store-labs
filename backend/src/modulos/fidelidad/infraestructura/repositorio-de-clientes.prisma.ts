import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { RepositorioDeClientes, RepositorioDeSesionesDeCliente } from '../aplicacion/puertos';
import type { Identidad } from '../dominio/cliente';

const DATOS = { id: true, nombre: true, correo: true, foto: true } as const;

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

  async listar(tx: Transaccion, buscar: string | undefined, limite: number) {
    const filas = await clienteDe(tx).cliente.findMany({
      where: buscar
        ? {
            OR: [
              { nombre: { contains: buscar, mode: 'insensitive' } },
              { correo: { contains: buscar, mode: 'insensitive' } },
            ],
          }
        : {},
      orderBy: { ultimoIngresoEn: 'desc' },
      take: limite,
      select: { ...DATOS, registradoEn: true, ultimoIngresoEn: true },
    });
    return filas.map(({ registradoEn, ultimoIngresoEn, ...cliente }) => ({
      ...cliente,
      registradoEn: registradoEn.toISOString(),
      ultimoIngresoEn: ultimoIngresoEn.toISOString(),
    }));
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
