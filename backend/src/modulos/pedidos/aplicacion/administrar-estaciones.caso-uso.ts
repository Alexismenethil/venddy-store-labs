import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { ConsultaDeSecciones } from '../../catalogo';
import { estacionPrincipal } from '../dominio/comanda';
import type { CambioDeEstacion, RepositorioDeEstaciones } from './puertos-de-cocina';

export class AdministrarEstaciones {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly estaciones: RepositorioDeEstaciones,
    private readonly secciones: ConsultaDeSecciones,
  ) {}

  listar(negocioId: string) {
    return this.trabajo.ejecutar(negocioId, (tx) => this.configuracion(tx));
  }

  crear(negocioId: string, nombre: string) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      await this.estaciones.preparar(tx, negocioId, true);
      const nueva = await this.estaciones.crear(tx, negocioId, nombre.trim());
      return { ...nueva, principal: false, seccionIds: [], personalIds: [] };
    });
  }

  cambiar(negocioId: string, id: string, cambio: CambioDeEstacion) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      await this.estaciones.preparar(tx, negocioId, true);
      const estaciones = await this.estaciones.configurar(tx);
      const estacion = estaciones.find((fila) => fila.id === id);
      if (!estacion)
        throw new ErrorDeDominio(
          'no-encontrado',
          'estacion-no-encontrada',
          'La estación no existe.',
        );
      const { seccionIds, personalIds, activa } = cambio;
      if (
        activa === false &&
        estacion.activa &&
        (estacion.seccionIds.length > 0 ||
          (seccionIds?.length ?? 0) > 0 ||
          estaciones.filter((fila) => fila.activa).length === 1 ||
          (await this.estaciones.tienePendientes(tx, id)))
      ) {
        throw new ErrorDeDominio(
          'conflicto',
          'estacion-en-uso',
          'La estación debe seguir activa. Revisa sus secciones y comandas.',
        );
      }
      const disponibles = seccionIds?.length
        ? new Set((await this.secciones.listar(tx)).map((s) => s.id))
        : null;
      if (
        seccionIds?.some((s) => !disponibles?.has(s)) ||
        (seccionIds?.length && !(activa ?? estacion.activa)) ||
        (personalIds && !(await this.estaciones.validarPersonal(tx, personalIds)))
      ) {
        throw new ErrorDeDominio(
          'regla-incumplida',
          'asignacion-no-valida',
          'Revisa las secciones y el personal de preparación.',
        );
      }
      await this.estaciones.cambiar(tx, negocioId, id, {
        ...cambio,
        nombre: cambio.nombre?.trim(),
      });
      return this.configuracion(tx);
    });
  }

  private async configuracion(tx: Transaccion) {
    const estaciones = await this.estaciones.configurar(tx);
    const secciones = await this.secciones.listar(tx);
    const principal = estacionPrincipal(estaciones);
    const asignaciones = new Map(
      estaciones.flatMap(({ id, seccionIds }) =>
        seccionIds.map((seccionId) => [seccionId, id] as const),
      ),
    );
    return {
      estaciones: estaciones.map((estacion) => ({
        ...estacion,
        principal: estacion.id === principal?.id,
      })),
      secciones: secciones.map((seccion) => ({
        ...seccion,
        estacionId: asignaciones.get(seccion.id) ?? null,
      })),
    };
  }
}
