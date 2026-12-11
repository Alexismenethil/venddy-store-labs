import type { Logger } from 'pino';
import {
  GeneradorDeTokensAleatorios,
  ResumidorSha256,
} from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { BuscarNegocioPorSubdominioCasoUso } from './aplicacion/buscar-negocio-por-subdominio.caso-uso';
import { AdministrarNegocios } from './aplicacion/negocios.casos-de-uso';
import { IngresoDeOperadores } from './aplicacion/operadores.casos-de-uso';
import type { VerificadorDeOperador } from './aplicacion/puertos';
import { RepositorioDeNegociosPrisma } from './infraestructura/repositorio-de-negocios.prisma';
import { RepositorioDeSesionesDeOperadorPrisma } from './infraestructura/repositorio-de-sesiones-de-operador.prisma';
import { rutasDePlataforma } from './presentacion/plataforma.rutas';

type Contratos = Pick<
  ConstructorParameters<typeof AdministrarNegocios>[0],
  'altaDelAdministrador' | 'revocacionDelPersonal' | 'estacionPrincipal'
>;

interface Dependencias extends Contratos {
  prisma: ClientePrisma;
  bitacora: Logger;
  operadores: readonly string[];
  verificador: VerificadorDeOperador | null;
}

export function crearModuloPlataforma({
  prisma,
  bitacora,
  operadores,
  verificador,
  ...contratos
}: Dependencias) {
  const negocios = new RepositorioDeNegociosPrisma(prisma);
  const ingreso = new IngresoDeOperadores({
    operadores,
    verificador,
    sesiones: new RepositorioDeSesionesDeOperadorPrisma(prisma),
    tokens: new GeneradorDeTokensAleatorios(),
    resumidor: new ResumidorSha256(),
  });
  const administracion = new AdministrarNegocios({
    ...contratos,
    negocios,
    trabajo: new UnidadDeTrabajoPrisma(prisma),
    registrar: (datos, accion) => bitacora.info(datos, accion),
  });
  return {
    buscarNegocio: new BuscarNegocioPorSubdominioCasoUso(negocios),
    rutas: rutasDePlataforma(ingreso, administracion),
  };
}
