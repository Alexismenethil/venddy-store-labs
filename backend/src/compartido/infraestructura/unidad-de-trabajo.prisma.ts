import type { Transaccion, UnidadDeTrabajo } from '../aplicacion/unidad-de-trabajo';
import { enNegocio, type TransaccionDeNegocio } from './contexto-de-negocio';
import type { ClientePrisma } from './prisma';

const clientes = new WeakMap<Transaccion, TransaccionDeNegocio>();

export function clienteDe(transaccion: Transaccion): TransaccionDeNegocio {
  const cliente = clientes.get(transaccion);
  if (!cliente) throw new Error('La unidad de trabajo ya no está activa.');
  return cliente;
}

export class UnidadDeTrabajoPrisma implements UnidadDeTrabajo {
  constructor(
    private readonly prisma: ClientePrisma,
    private readonly soloLectura = false,
  ) {}

  ejecutar<T>(negocioId: string, trabajo: (transaccion: Transaccion) => Promise<T>): Promise<T> {
    return enNegocio(
      this.prisma,
      negocioId,
      async (cliente) => {
        const transaccion = {} as Transaccion;
        clientes.set(transaccion, cliente);
        try {
          return await trabajo(transaccion);
        } finally {
          clientes.delete(transaccion);
        }
      },
      { maxWaitMs: 8000, plazoMs: 8000, soloLectura: this.soloLectura },
    );
  }
}
