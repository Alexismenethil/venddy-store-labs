import express, { type Express } from 'express';
import type { Logger } from 'pino';
import type { ClientePrisma } from './compartido/infraestructura/prisma';
import {
  type DocumentoOpenApi,
  rutasDeDocumentacion,
  validadorDelContrato,
} from './compartido/presentacion/contrato';
import {
  manejadorDeErrores,
  rutaNoEncontrada,
} from './compartido/presentacion/manejador-de-errores';
import { registroDeSolicitudes } from './compartido/presentacion/registro-de-solicitudes';
import { type ConsultaDeSalud, rutasDeSalud } from './compartido/presentacion/salud.rutas';
import { type OpcionesDeSeguridad, seguridad } from './compartido/presentacion/seguridad';
import { crearModuloCatalogo } from './modulos/catalogo/catalogo.modulo';
import { crearModuloPlataforma } from './modulos/plataforma/plataforma.modulo';

export interface DependenciasDeApp {
  configuracion: OpcionesDeSeguridad & { proxiesConfiables: number; cartaTtlMs: number };
  bitacora: Logger;
  prisma: ClientePrisma;
  contrato: DocumentoOpenApi;
  consultarSalud: ConsultaDeSalud;
  version: string;
  validarRespuestas: boolean;
}

export function crearApp(dependencias: DependenciasDeApp): Express {
  const { configuracion, bitacora, prisma, contrato, consultarSalud, version, validarRespuestas } =
    dependencias;
  const plataforma = crearModuloPlataforma({ prisma });
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', configuracion.proxiesConfiables);

  app.use(registroDeSolicitudes(bitacora));
  app.use(seguridad(configuracion));
  app.use(express.json({ limit: '100kb' }));

  app.use(rutasDeDocumentacion(contrato));
  app.use(validadorDelContrato(contrato, validarRespuestas));
  app.use(rutasDeSalud(consultarSalud, version));
  const catalogo = crearModuloCatalogo({
    prisma,
    buscarNegocio: plataforma.buscarNegocio,
    cartaTtlMs: configuracion.cartaTtlMs,
  });
  app.use(catalogo.rutas);

  app.use(rutaNoEncontrada);
  app.use(manejadorDeErrores());
  return app;
}
