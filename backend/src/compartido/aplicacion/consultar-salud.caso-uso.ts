export interface DependenciaVerificable {
  readonly nombre: string;
  comprobar(): Promise<void>;
}

export type EstadoDeDependencia = 'disponible' | 'no-disponible';

export interface InformeDeSalud {
  listo: boolean;
  dependencias: Record<string, EstadoDeDependencia>;
}

export class ConsultarSaludCasoUso {
  constructor(private readonly dependencias: readonly DependenciaVerificable[]) {}

  async ejecutar(): Promise<InformeDeSalud> {
    const estados = await Promise.all(
      this.dependencias.map(async (dependencia) => {
        const estado: EstadoDeDependencia = await dependencia.comprobar().then(
          () => 'disponible',
          () => 'no-disponible',
        );
        return [dependencia.nombre, estado] as const;
      }),
    );

    return {
      listo: estados.every(([, estado]) => estado === 'disponible'),
      dependencias: Object.fromEntries(estados),
    };
  }
}
