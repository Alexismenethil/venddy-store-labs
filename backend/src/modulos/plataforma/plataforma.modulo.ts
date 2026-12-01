import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { BuscarNegocioPorSubdominioCasoUso } from './aplicacion/buscar-negocio-por-subdominio.caso-uso';
import { RepositorioDeNegociosPrisma } from './infraestructura/repositorio-de-negocios.prisma';

export function crearModuloPlataforma({ prisma }: { prisma: ClientePrisma }) {
  return {
    buscarNegocio: new BuscarNegocioPorSubdominioCasoUso(new RepositorioDeNegociosPrisma(prisma)),
  };
}
