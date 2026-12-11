import { Router } from 'express';
import type { Logger } from 'pino';
import {
  GeneradorDeTokensAleatorios,
  ResumidorSha256,
} from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { AltaPropia, PropuestasDeNegocio } from './aplicacion/altas.casos-de-uso';
import { BuscarNegocioPorSubdominioCasoUso } from './aplicacion/buscar-negocio-por-subdominio.caso-uso';
import { AdministrarNegocios } from './aplicacion/negocios.casos-de-uso';
import { IngresoDeOperadores } from './aplicacion/operadores.casos-de-uso';
import type { AsistenteDeAltas, AvisoDeAltas, VerificadorDeOperador } from './aplicacion/puertos';
import { AvisosPorCorreo } from './infraestructura/avisos-por-correo.resend';
import { RepositorioDeNegociosPrisma } from './infraestructura/repositorio-de-negocios.prisma';
import { RepositorioDeSesionesDeOperadorPrisma } from './infraestructura/repositorio-de-sesiones-de-operador.prisma';
import { rutasDeAltas } from './presentacion/altas.rutas';
import { rutasDePlataforma } from './presentacion/plataforma.rutas';

type Contratos = Pick<
  ConstructorParameters<typeof AdministrarNegocios>[0],
  'altaDelAdministrador' | 'revocacionDelPersonal' | 'estacionPrincipal' | 'cartaInicial'
>;

interface Dependencias extends Contratos {
  prisma: ClientePrisma;
  bitacora: Logger;
  operadores: readonly string[];
  verificador: VerificadorDeOperador | null;
  asistente: AsistenteDeAltas;
  avisos: AvisoDeAltas | null;
}

export function avisosDeAltas(opciones: {
  resendClave?: string;
  correoRemitente?: string;
  operadoresDePlataforma?: string[];
  origenWeb: string;
}): AvisoDeAltas | null {
  if (!opciones.resendClave) return null;
  return new AvisosPorCorreo({
    clave: opciones.resendClave,
    remitente: opciones.correoRemitente ?? 'Venddy <onboarding@resend.dev>',
    destinatarios: opciones.operadoresDePlataforma ?? [],
    origenWeb: opciones.origenWeb,
  });
}

export function crearModuloPlataforma({
  prisma,
  bitacora,
  operadores,
  verificador,
  asistente,
  avisos,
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
  const registrar = (datos: object, accion: string) => bitacora.info(datos, accion);
  const administracion = new AdministrarNegocios({
    ...contratos,
    negocios,
    trabajo: new UnidadDeTrabajoPrisma(prisma),
    registrar,
  });
  const propuestas = new PropuestasDeNegocio({ asistente, negocios });
  const altas = new AltaPropia({
    verificador,
    negocios,
    propuestas,
    administracion,
    avisos,
    registrar,
  });
  return {
    buscarNegocio: new BuscarNegocioPorSubdominioCasoUso(negocios),
    rutas: Router().use(
      rutasDePlataforma(ingreso, administracion, propuestas),
      rutasDeAltas(altas),
    ),
  };
}
