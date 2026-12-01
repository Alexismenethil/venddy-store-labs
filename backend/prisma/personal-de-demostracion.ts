import type { Prisma } from '../src/generated/prisma/client';
import type { Rol } from '../src/modulos/administracion';
import { ResumidorDePinScrypt } from '../src/modulos/administracion/infraestructura/resumidor-de-pin.scrypt';

export const PERSONAL_DE_DEMOSTRACION: {
  nombre: string;
  rol: Rol;
  pin: string;
  activo?: boolean;
}[] = [
  { nombre: 'Ana', rol: 'administrador', pin: '384726' },
  { nombre: 'Luis', rol: 'caja', pin: '298415' },
  { nombre: 'María', rol: 'preparacion', pin: '653018' },
  { nombre: 'Rosa', rol: 'preparacion', pin: '917052', activo: false },
];

export async function sembrarPersonal(
  tx: Prisma.TransactionClient,
  negocioId: string,
  id: (clave: string) => string,
  subdominio: string,
): Promise<void> {
  const resumidor = new ResumidorDePinScrypt();
  const personas = [...PERSONAL_DE_DEMOSTRACION];
  if (subdominio === 'dulce-portal')
    personas.push({ nombre: 'Jorge', rol: 'preparacion', pin: '417263' });
  const filas = await Promise.all(
    personas.map(async ({ nombre, rol, pin, activo = true }) => ({
      id: id(`personal:${nombre}`),
      negocioId,
      nombre,
      rol,
      activo,
      pinResumen: await resumidor.resumir(pin),
    })),
  );
  await tx.personal.createMany({ data: filas, skipDuplicates: true });
}
