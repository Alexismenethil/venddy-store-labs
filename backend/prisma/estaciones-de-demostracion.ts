import type { Prisma } from '../src/generated/prisma/client';
import type { NegocioDeDemostracion } from './datos-de-demostracion';

export async function sembrarEstaciones(
  tx: Prisma.TransactionClient,
  negocioId: string,
  negocio: NegocioDeDemostracion,
  id: (clave: string) => string,
) {
  await tx.estacion.createMany({
    data: [
      { negocioId, nombre: 'Cocina', orden: 0 },
      { negocioId, nombre: 'Barra', orden: 1 },
    ],
    skipDuplicates: true,
  });
  const [cocina, barra] = await tx.estacion.findMany({
    where: { negocioId, orden: { in: [0, 1] } },
    orderBy: { orden: 'asc' },
  });
  if (!cocina || !barra) throw new Error('La semilla no encontró la cocina y la barra.');
  const claves = negocio.secciones.map(({ clave }) => clave);
  const estaciones = [
    {
      id: cocina.id,
      persona: 'María',
      secciones: claves.filter((clave) => !negocio.barra.includes(clave)),
    },
    { id: barra.id, persona: 'Jorge', secciones: negocio.barra },
  ];
  for (const { id: estacionId, persona, secciones } of estaciones) {
    await tx.seccionEnEstacion.createMany({
      data: secciones.map((seccion) => ({
        negocioId,
        estacionId,
        seccionId: id(`seccion:${seccion}`),
      })),
      skipDuplicates: true,
    });
    await tx.personalEnEstacion.createMany({
      data: [{ negocioId, estacionId, personalId: id(`personal:${persona}`) }],
      skipDuplicates: true,
    });
  }
}
