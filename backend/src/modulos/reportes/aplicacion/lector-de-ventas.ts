import type { ReporteDeVentas } from '../dominio/reporte';

export interface LectorDeVentas {
  estado(negocioId: string): Promise<unknown>;
  leer(negocioId: string, reporte: ReporteDeVentas): Promise<unknown>;
  responder(negocioId: string, pregunta: string, reporte: ReporteDeVentas): Promise<unknown>;
}
