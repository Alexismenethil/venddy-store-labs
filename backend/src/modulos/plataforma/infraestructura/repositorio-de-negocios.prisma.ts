import type { ClientePrisma } from '../../../compartido/infraestructura/prisma';
import type { Negocio, RepositorioDeNegocios } from '../dominio/negocio';

export class RepositorioDeNegociosPrisma implements RepositorioDeNegocios {
  constructor(private readonly prisma: ClientePrisma) {}

  buscarPorSubdominio(subdominio: string): Promise<Negocio | null> {
    return this.prisma.negocio.findUnique({
      where: { subdominio },
      select: { id: true, nombre: true, subdominio: true, estado: true, tipo: true },
    });
  }
}
