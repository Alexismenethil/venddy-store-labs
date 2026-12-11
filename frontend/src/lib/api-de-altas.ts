import { opcionesDePersonal, solicitar } from './cliente-http';
import type { components } from './tipos-api';

type Esquemas = components['schemas'];
export type EstadoDeAltaPropia = Esquemas['EstadoDeAltaPropia'];

const ALTAS = '/api/v1/altas';
const PLAZO_DE_LA_IA_MS = 40_000;
const PLAZO_DEL_ALTA_MS = 15_000;

export function consultarAltaPropia(credencial: string): Promise<EstadoDeAltaPropia> {
  return solicitar(`${ALTAS}/asistente`, opcionesDePersonal('GET', credencial));
}

export function proponerNegocioPropio(
  credencial: string,
  descripcion: string,
): Promise<Esquemas['PropuestaConCupo']> {
  return solicitar(
    `${ALTAS}/propuestas`,
    opcionesDePersonal('POST', credencial, { descripcion }),
    PLAZO_DE_LA_IA_MS,
  );
}

export function crearNegocioPropio(
  credencial: string,
  alta: Esquemas['AltaDeNegocio'],
): Promise<Esquemas['NegocioCreado']> {
  return solicitar(ALTAS, opcionesDePersonal('POST', credencial, alta), PLAZO_DEL_ALTA_MS);
}

export function datosDeLaCredencial(credencial: string): { nombre: string; correo: string } {
  try {
    const parte = credencial.startsWith('local.')
      ? credencial.slice(6)
      : (credencial.split('.')[1] ?? '');
    const binario = atob(parte.replace(/-/g, '+').replace(/_/g, '/'));
    const datos = JSON.parse(
      decodeURIComponent(
        Array.from(
          binario,
          (letra) => `%${letra.charCodeAt(0).toString(16).padStart(2, '0')}`,
        ).join(''),
      ),
    );
    return {
      nombre: String(datos.nombre ?? datos.name ?? ''),
      correo: String(datos.correo ?? datos.email ?? ''),
    };
  } catch {
    return { nombre: '', correo: '' };
  }
}
