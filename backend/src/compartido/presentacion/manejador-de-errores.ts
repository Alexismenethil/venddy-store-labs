import type { ErrorRequestHandler, RequestHandler } from 'express';
import { error as erroresDelContrato } from 'express-openapi-validator';
import { ErrorDeDominio, type TipoDeError } from '../dominio/errores';
import { crearProblema, type DatosDeProblema, ProblemaHttp } from './problema';

const POR_TIPO_DE_DOMINIO: Record<TipoDeError, { estado: number; titulo: string }> = {
  'no-encontrado': { estado: 404, titulo: 'Recurso no encontrado' },
  conflicto: { estado: 409, titulo: 'Conflicto con el estado actual' },
  'regla-incumplida': { estado: 422, titulo: 'Regla de negocio incumplida' },
  'no-autenticado': { estado: 401, titulo: 'Autenticación requerida' },
  prohibido: { estado: 403, titulo: 'Operación no permitida' },
  'no-disponible': { estado: 503, titulo: 'Servicio no disponible' },
  'limite-alcanzado': { estado: 429, titulo: 'Límite alcanzado' },
};

const NO_ENCONTRADO = { codigo: 'recurso-no-encontrado', titulo: 'Recurso no encontrado' };

const POR_ESTADO_HTTP: Partial<Record<number, { codigo: string; titulo: string }>> = {
  400: { codigo: 'solicitud-invalida', titulo: 'Solicitud inválida' },
  404: NO_ENCONTRADO,
  405: { codigo: 'metodo-no-permitido', titulo: 'Método no permitido' },
  406: { codigo: 'formato-no-aceptable', titulo: 'Formato no aceptable' },
  413: { codigo: 'carga-demasiado-grande', titulo: 'Carga demasiado grande' },
  415: { codigo: 'tipo-de-contenido-no-admitido', titulo: 'Tipo de contenido no admitido' },
};

const SOLICITUD_RECHAZADA = { codigo: 'solicitud-rechazada', titulo: 'Solicitud rechazada' };

const ERRORES_DEL_CONTRATO = [
  erroresDelContrato.BadRequest,
  erroresDelContrato.NotFound,
  erroresDelContrato.MethodNotAllowed,
  erroresDelContrato.NotAcceptable,
  erroresDelContrato.RequestEntityTooLarge,
  erroresDelContrato.UnsupportedMediaType,
];

const ERROR_INTERNO: DatosDeProblema = {
  estado: 500,
  codigo: 'error-interno',
  titulo: 'Error interno',
  detalle: 'Ocurrió un error inesperado. Comunica el idSolicitud para rastrearlo.',
};

export const rutaNoEncontrada: RequestHandler = (_req, _res, next) => {
  next(new ProblemaHttp({ estado: 404, ...NO_ENCONTRADO }));
};

export function manejadorDeErrores(): ErrorRequestHandler {
  return (error, req, res, _next) => {
    const datos = traducir(error);
    if (datos.estado >= 500) req.log.error({ err: error }, 'Error no controlado');
    res
      .status(datos.estado)
      .type('application/problem+json')
      .json(crearProblema(datos, String(req.id)));
  };
}

function traducir(error: unknown): DatosDeProblema {
  if (error instanceof ProblemaHttp) return error.datos;

  if (error instanceof ErrorDeDominio) {
    return { ...POR_TIPO_DE_DOMINIO[error.tipo], codigo: error.codigo, detalle: error.message };
  }

  if (ERRORES_DEL_CONTRATO.some((clase) => error instanceof clase)) {
    const { status, errors } = error as InstanceType<(typeof ERRORES_DEL_CONTRATO)[number]>;
    const base = POR_ESTADO_HTTP[status];
    if (base) {
      return {
        estado: status,
        ...base,
        detalle: 'La solicitud no cumple el contrato de la API.',
        errores: errors.map(({ path, message }) => ({ campo: path, mensaje: message })),
      };
    }
  }

  if (esErrorDelCliente(error)) {
    if (error.type === 'entity.parse.failed') {
      return {
        estado: 400,
        codigo: 'json-invalido',
        titulo: 'JSON inválido',
        detalle: 'El cuerpo de la solicitud no es JSON válido.',
      };
    }
    return { estado: error.status, ...(POR_ESTADO_HTTP[error.status] ?? SOLICITUD_RECHAZADA) };
  }

  return ERROR_INTERNO;
}

function esErrorDelCliente(error: unknown): error is { status: number; type?: unknown } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'expose' in error &&
    error.expose === true &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  );
}
