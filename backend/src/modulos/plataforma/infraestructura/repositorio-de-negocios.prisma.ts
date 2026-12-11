import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { ClientePrisma } from '../../../compartido/infraestructura/prisma';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { CambioDeNegocio, Negocio, RepositorioDeNegocios } from '../dominio/negocio';

const datos = {
  id: true,
  nombre: true,
  subdominio: true,
  tipo: true,
  estado: true,
  pagadoHasta: true,
  correoDelDueno: true,
  creadoEn: true,
} as const;

type Fila = Omit<Negocio, 'pagadoHasta'> & { pagadoHasta: Date };

const convertir = ({ pagadoHasta, ...fila }: Fila): Negocio => ({
  ...fila,
  pagadoHasta: pagadoHasta.toISOString().slice(0, 10),
});

const fechaDePago = (fecha: string) => new Date(`${fecha}T00:00:00Z`);

export class RepositorioDeNegociosPrisma implements RepositorioDeNegocios<Transaccion> {
  constructor(private readonly prisma: ClientePrisma) {}

  async buscarPorSubdominio(subdominio: string): Promise<Negocio | null> {
    const fila = await this.prisma.negocio.findUnique({
      where: { subdominio },
      select: datos,
    });
    return fila ? convertir(fila) : null;
  }

  async buscarPorDueno(correo: string): Promise<Negocio | null> {
    const fila = await this.prisma.negocio.findUnique({
      where: { correoDelDueno: correo },
      select: datos,
    });
    return fila ? convertir(fila) : null;
  }

  async listar() {
    const filas = await this.prisma.negocio.findMany({
      orderBy: [{ estado: 'asc' }, { pagadoHasta: 'asc' }, { nombre: 'asc' }],
      select: datos,
    });
    return filas.map(convertir);
  }

  async nuevoId() {
    const [fila] = await this.prisma.$queryRaw<{ id: string }[]>`SELECT uuidv7() AS id`;
    if (!fila) throw new Error('No se generó el identificador del negocio.');
    return fila.id;
  }

  async crear(tx: Transaccion, { pagadoHasta, ...negocio }: Omit<Negocio, 'creadoEn'>) {
    try {
      const fila = await clienteDe(tx).negocio.create({
        data: { ...negocio, pagadoHasta: fechaDePago(pagadoHasta) },
        select: datos,
      });
      return convertir(fila);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ErrorDeDominio(
          'conflicto',
          'subdominio-ocupado',
          'El subdominio ya está en uso.',
        );
      }
      throw error;
    }
  }

  async bloquear(tx: Transaccion, id: string) {
    const db = clienteDe(tx);
    const filas = await db.$queryRaw<
      { id: string }[]
    >`SELECT id FROM negocios WHERE id = ${id}::uuid FOR UPDATE`;
    if (filas.length === 0) return null;
    return convertir(await db.negocio.findUniqueOrThrow({ where: { id }, select: datos }));
  }

  async cambiar(tx: Transaccion, id: string, { estado, pagadoHasta }: CambioDeNegocio) {
    const fila = await clienteDe(tx).negocio.update({
      where: { id },
      data: {
        estado,
        pagadoHasta: pagadoHasta === undefined ? undefined : fechaDePago(pagadoHasta),
      },
      select: datos,
    });
    return convertir(fila);
  }
}
