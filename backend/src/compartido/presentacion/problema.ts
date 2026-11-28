export const TIPO_DE_PROBLEMA = 'https://venddy.store/problemas/';

export interface DetalleDeCampo {
  campo: string;
  mensaje: string;
}

export interface DatosDeProblema {
  estado: number;
  codigo: string;
  titulo: string;
  detalle?: string;
  errores?: DetalleDeCampo[];
}

export interface Problema {
  type: string;
  title: string;
  status: number;
  detail?: string;
  codigo: string;
  idSolicitud: string;
  errores?: DetalleDeCampo[];
}

export class ProblemaHttp extends Error {
  override readonly name = 'ProblemaHttp';

  constructor(readonly datos: DatosDeProblema) {
    super(datos.titulo);
  }
}

export function crearProblema(datos: DatosDeProblema, idSolicitud: string): Problema {
  return {
    type: `${TIPO_DE_PROBLEMA}${datos.codigo}`,
    title: datos.titulo,
    status: datos.estado,
    ...(datos.detalle ? { detail: datos.detalle } : {}),
    codigo: datos.codigo,
    idSolicitud,
    ...(datos.errores?.length ? { errores: datos.errores } : {}),
  };
}
