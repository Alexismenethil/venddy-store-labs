import { ReservaDeExistenciasPrisma } from './infraestructura/reserva-de-existencias.prisma';

export function crearModuloInventario() {
  return { existencias: new ReservaDeExistenciasPrisma() };
}
