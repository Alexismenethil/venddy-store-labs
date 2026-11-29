import {
  GeneradorDeTokensAleatorios,
  ResumidorSha256,
} from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { AdministrarPersonal } from './aplicacion/personal.casos-de-uso';
import { SesionesDelPersonal } from './aplicacion/sesiones.casos-de-uso';
import { RepositorioDePersonalPrisma } from './infraestructura/repositorio-de-personal.prisma';
import { RepositorioDeSesionesPrisma } from './infraestructura/repositorio-de-sesiones.prisma';
import { ResumidorDePinScrypt } from './infraestructura/resumidor-de-pin.scrypt';
import { accesoPersonal, autenticarPersonal, exigirPermiso } from './presentacion/autorizacion';
import { rutasDePersonal } from './presentacion/personal.rutas';

export function crearModuloAdministracion(
  prisma: ClientePrisma,
  resolver: (subdominio: string) => Promise<{ id: string } | null>,
) {
  const trabajo = new UnidadDeTrabajoPrisma(prisma);
  const personal = new RepositorioDePersonalPrisma();
  const sesiones = new RepositorioDeSesionesPrisma();
  const pin = new ResumidorDePinScrypt();
  const acceso = new SesionesDelPersonal({
    trabajo,
    personal,
    sesiones,
    pin,
    resumidor: new ResumidorSha256(),
    tokens: new GeneradorDeTokensAleatorios(),
  });
  const autenticar = autenticarPersonal(resolver, acceso);
  return {
    rutas: rutasDePersonal(
      resolver,
      acceso,
      new AdministrarPersonal(trabajo, personal, sesiones, pin),
      autenticar,
    ),
    autenticar,
    exigirPermiso,
    negocioAutenticado: (res: Parameters<typeof accesoPersonal>[0]) =>
      accesoPersonal(res).negocioId,
  };
}
