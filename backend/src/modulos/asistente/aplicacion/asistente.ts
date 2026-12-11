import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { type Ambito, claveDe, cupoDe, hoyEnLima } from '../dominio/cupo';
import {
  ESQUEMA_DE_LECTURA,
  instruccionesDeLectura,
  normalizarLectura,
  type ResumenDeVentas,
} from '../dominio/lectura';
import {
  ESQUEMA_DE_RESPUESTA,
  instruccionesDePregunta,
  normalizarRespuesta,
} from '../dominio/pregunta';
import {
  esquemaDePropuesta,
  instruccionesDePropuesta,
  normalizarPropuesta,
  type PaletaParaIa,
  validarDescripcion,
} from '../dominio/propuesta';
import type { ModeloDeLenguaje, RepositorioDeConsumo, SolicitudAlModelo } from './puertos';

interface Dependencias {
  modelo: ModeloDeLenguaje | null;
  consumo: RepositorioDeConsumo;
  paletas: readonly PaletaParaIa[];
  registrar: (datos: Record<string, unknown>, mensaje: string) => void;
  hoy?: () => string;
}

export class Asistente {
  constructor(private readonly deps: Dependencias) {}

  private hoy() {
    return this.deps.hoy?.() ?? hoyEnLima(new Date());
  }

  async estado(ambito: Ambito) {
    const usadas = await this.deps.consumo.usadas(claveDe(ambito), this.hoy());
    return { disponible: this.deps.modelo !== null, cupo: cupoDe(ambito, usadas) };
  }

  async proponerNegocio(ambito: Ambito, descripcion: string) {
    const { paletas } = this.deps;
    const solicitud = {
      instrucciones: instruccionesDePropuesta(validarDescripcion(descripcion), paletas),
      esquema: esquemaDePropuesta(paletas),
    };
    return this.consultar(ambito, 'propuesta-de-negocio', solicitud, (bruta) =>
      normalizarPropuesta(bruta, paletas),
    );
  }

  async leerVentas(negocioId: string, reporte: ResumenDeVentas) {
    const solicitud = {
      instrucciones: instruccionesDeLectura(reporte),
      esquema: ESQUEMA_DE_LECTURA,
    };
    return this.consultar({ tipo: 'negocio', negocioId }, 'lectura-de-ventas', solicitud, (bruta) =>
      normalizarLectura(bruta),
    );
  }

  async responderPregunta(negocioId: string, pregunta: string, reporte: ResumenDeVentas) {
    const solicitud = {
      instrucciones: instruccionesDePregunta(pregunta, reporte),
      esquema: ESQUEMA_DE_RESPUESTA,
      razonamiento: 'bajo' as const,
    };
    return this.consultar(
      { tipo: 'negocio', negocioId },
      'pregunta-al-asistente',
      solicitud,
      normalizarRespuesta,
    );
  }

  private async consultar<T>(
    ambito: Ambito,
    funcion: string,
    solicitud: SolicitudAlModelo,
    normalizar: (bruta: unknown) => T,
  ) {
    const { modelo, consumo, registrar } = this.deps;
    if (!modelo) {
      throw new ErrorDeDominio(
        'no-disponible',
        'asistente-no-disponible',
        'El asistente con IA aún no está activo.',
      );
    }
    const clave = claveDe(ambito);
    const fecha = this.hoy();
    const { limite } = cupoDe(ambito, 0);
    const usadas = await consumo.tomar(clave, fecha, limite);
    if (usadas === null) {
      throw new ErrorDeDominio(
        'limite-alcanzado',
        'cupo-de-ia-agotado',
        `Ya usaste las ${limite} consultas a la IA de hoy. Vuelve mañana.`,
      );
    }
    const datos = { proveedor: modelo.proveedor, funcion, ambito: ambito.tipo };
    try {
      const resultado = normalizar(await modelo.generar(solicitud));
      registrar(datos, 'Consulta al asistente');
      return { resultado, cupo: cupoDe(ambito, usadas) };
    } catch (error) {
      await consumo.devolver(clave, fecha);
      registrar(
        { ...datos, motivo: error instanceof Error ? error.message : String(error) },
        'Consulta al asistente sin respuesta',
      );
      throw new ErrorDeDominio(
        'no-disponible',
        'asistente-sin-respuesta',
        'El asistente no respondió. Intenta de nuevo en un momento.',
      );
    }
  }
}
