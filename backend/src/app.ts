import express, { type Express } from 'express';
import type { Logger } from 'pino';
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

export interface DependenciasDeApp {
  configuracion: OpcionesDeSeguridad & { proxiesConfiables: number };
  bitacora: Logger;
  contrato: DocumentoOpenApi;
  consultarSalud: ConsultaDeSalud;
  version: string;
  validarRespuestas: boolean;
}

export function crearApp(dependencias: DependenciasDeApp): Express {
  const { configuracion, bitacora, contrato, consultarSalud, version, validarRespuestas } =
    dependencias;
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', configuracion.proxiesConfiables);

  app.use(registroDeSolicitudes(bitacora));
  app.use(seguridad(configuracion));
  app.use(express.json({ limit: '100kb' }));

  app.use(rutasDeDocumentacion(contrato));
  app.use(validadorDelContrato(contrato, validarRespuestas));
  app.use(rutasDeSalud(consultarSalud, version));
  app.use(crearModuloCatalogo().rutas);

  app.use(rutaNoEncontrada);
  app.use(manejadorDeErrores());
  return app;
}
