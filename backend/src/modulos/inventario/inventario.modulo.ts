import { ResumidorSha256 } from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { AdministrarExistencias } from './aplicacion/administrar-existencias';
import { RepositorioDeInventarioPrisma } from './infraestructura/repositorio-de-inventario.prisma';
import { ReservaDeExistenciasPrisma } from './infraestructura/reserva-de-existencias.prisma';
import { type ProteccionDeInventario, rutasDeInventario } from './presentacion/inventario.rutas';

export function crearModuloInventario(
  prisma: ClientePrisma,
  invalidarCarta: (id: string) => void,
  proteccion: ProteccionDeInventario,
) {
  const consulta = new RepositorioDeInventarioPrisma();
  const operaciones = new AdministrarExistencias(
    new UnidadDeTrabajoPrisma(prisma),
    consulta,
    new ResumidorSha256(),
    invalidarCarta,
  );
  return {
    existencias: new ReservaDeExistenciasPrisma(),
    consulta,
    rutas: rutasDeInventario(operaciones, proteccion),
  };
}
