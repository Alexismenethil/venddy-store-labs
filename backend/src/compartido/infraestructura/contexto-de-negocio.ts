import type { Prisma } from '../../generated/prisma/client';
import type { ClientePrisma } from './prisma';

export type TransaccionDeNegocio = Prisma.TransactionClient;

export interface OpcionesDeContexto {
  soloLectura?: boolean;
}

export function enNegocio<T>(
  prisma: ClientePrisma,
  negocioId: string,
  trabajo: (transaccion: TransaccionDeNegocio) => Promise<T>,
  { soloLectura = false }: OpcionesDeContexto = {},
): Promise<T> {
  return prisma.$transaction(
    async (transaccion) => {
      if (soloLectura) await transaccion.$executeRaw`SET TRANSACTION READ ONLY`;
      await transaccion.$executeRaw`SELECT set_config('app.negocio_id', ${negocioId}, true)`;
      return trabajo(transaccion);
    },
    { isolationLevel: soloLectura ? 'RepeatableRead' : 'ReadCommitted' },
  );
}
