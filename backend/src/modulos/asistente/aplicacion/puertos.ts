export interface SolicitudAlModelo {
  instrucciones: string;
  esquema: Record<string, unknown>;
  razonamiento?: 'bajo' | 'medio';
}

export interface ModeloDeLenguaje {
  readonly proveedor: string;
  generar(solicitud: SolicitudAlModelo): Promise<unknown>;
}

export interface RepositorioDeConsumo {
  tomar(clave: string, fecha: string, limite: number): Promise<number | null>;
  devolver(clave: string, fecha: string): Promise<void>;
  usadas(clave: string, fecha: string): Promise<number>;
}
