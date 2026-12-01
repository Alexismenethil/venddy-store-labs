import { opcionesDePersonal, rutaDeNegocio, solicitar, solicitarArchivo } from './cliente-http';
import type { components } from './tipos-api';

export type ReporteDeVentas = components['schemas']['ReporteDeVentas'];
export interface PeriodoDelReporte {
  desde: string;
  hasta: string;
}

const PLAZO_DEL_REPORTE_MS = 15_000;

function ruta(subdominio: string, archivo: string, { desde, hasta }: PeriodoDelReporte) {
  return `${rutaDeNegocio(subdominio)}/reportes/${archivo}?${new URLSearchParams({ desde, hasta })}`;
}

export function consultarReporte(subdominio: string, token: string, periodo: PeriodoDelReporte) {
  return solicitar<ReporteDeVentas>(
    ruta(subdominio, 'ventas', periodo),
    opcionesDePersonal('GET', token),
    PLAZO_DEL_REPORTE_MS,
  );
}

export async function descargarReporte(
  subdominio: string,
  token: string,
  periodo: PeriodoDelReporte,
) {
  const archivo = await solicitarArchivo(
    ruta(subdominio, 'ventas.csv', periodo),
    opcionesDePersonal('GET', token),
    PLAZO_DEL_REPORTE_MS,
  );
  return { nombre: `ventas-${subdominio}-${periodo.desde}-${periodo.hasta}.csv`, archivo };
}
