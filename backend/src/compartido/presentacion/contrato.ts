import { readFileSync } from 'node:fs';
import { Router } from 'express';
import * as OpenApiValidator from 'express-openapi-validator';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';

type OpcionesDelValidador = Parameters<typeof OpenApiValidator.middleware>[0];

export type DocumentoOpenApi = Exclude<OpcionesDelValidador['apiSpec'], string>;

export function leerContrato(ruta: string): DocumentoOpenApi {
  return parse(readFileSync(ruta, 'utf8')) as DocumentoOpenApi;
}

export function rutasDeDocumentacion(documento: DocumentoOpenApi): Router {
  const rutas = Router();
  rutas.get('/api-docs/openapi.json', (_req, res) => {
    res.json(documento);
  });
  rutas.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(documento, { customSiteTitle: 'Venddy Store API' }),
  );
  return rutas;
}

export function validadorDelContrato(documento: DocumentoOpenApi, validarRespuestas: boolean) {
  return OpenApiValidator.middleware({
    apiSpec: structuredClone(documento),
    validateSecurity: false,
    validateRequests: { allowUnknownQueryParameters: false },
    validateResponses: validarRespuestas,
    ignorePaths: /^\/api-docs(\/|$)/,
  });
}
